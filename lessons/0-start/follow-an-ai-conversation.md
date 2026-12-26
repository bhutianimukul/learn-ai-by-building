---
id: 0-start/follow-an-ai-conversation
title: Follow an AI conversation
build: Decode a real model release line by line. Turn its name into gigabytes, a gap between two scores into a count of tasks, and each claim into the list of things it leaves out.
minutes: 20
moving: true
checked: 2026-12-25
review_after: 2027-01-24
needs: ["parameters", "token"]
widget: follow-an-ai-conversation
sources:
  - Qwen Team, Qwen4-35B-A3B model card | https://huggingface.co/Qwen/Qwen4-35B-A3B | 2026-12-03, updated 2026-12-07
  - Hugging Face, file list of Qwen/Qwen4-35B-A3B | https://huggingface.co/Qwen/Qwen4-35B-A3B/tree/main | opened 2026-12-25
  - Hugging Face API, Qwen/Qwen4-35B-A3B (parameter count and file size) | https://huggingface.co/api/models/Qwen/Qwen4-35B-A3B | opened 2026-12-25
  - Hugging Face API, Qwen/Qwen4-35B-A3B-FP8 | https://huggingface.co/api/models/Qwen/Qwen4-35B-A3B-FP8 | opened 2026-12-25
  - Hugging Face, Welcome Qwen 4, Cutting-edge intelligence on-device | https://huggingface.co/blog/qwen4 | 2026-12-04
  - Qwen Cloud, Qwen4-35B-A3B model page (price and limits) | https://www.qwencloud.com/models/qwen4-35b-a3b | opened 2026-12-25
  - ggml-org, Qwen4-35B-A3B-GGUF (files and notes) | https://huggingface.co/ggml-org/Qwen4-35B-A3B-GGUF | 2026-12-04
  - unsloth, Qwen4-35B-A3B-GGUF, notes on the n-gram table | https://huggingface.co/unsloth/Qwen4-35B-A3B-GGUF/blob/main/engram/README.md | opened 2026-12-25
  - Hugging Face API, Qwen/Qwen3.8-27B | https://huggingface.co/api/models/Qwen/Qwen3.8-27B | opened 2026-12-25
  - Hugging Face Hub docs, GGUF (quantization types) | https://huggingface.co/docs/hub/gguf | opened 2026-12-25
  - OpenAI, Why SWE-bench Verified no longer measures frontier coding capabilities | https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/ | 2026-02-23
  - OpenAI, Separating signal from noise in coding evaluations | https://openai.com/index/separating-signal-from-noise-coding-evaluations/ | 2026-07-08
  - Anthropic, Introducing Claude Opus 5.6 and Claude Sonnet 5.6 | https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6 | 2026-12-21
  - Anthropic, Models overview | https://platform.claude.com/docs/en/models/overview | opened 2026-12-25
  - Artificial Analysis, Qwen4-35B-A3B (scores on its own page) | https://artificialanalysis.ai/models/qwen4-35b-a3b | opened 2026-12-25
  - Artificial Analysis, Qwen3.8-Flash-Next | https://artificialanalysis.ai/models/qwen3-8-flash-next | opened 2026-12-25
  - Artificial Analysis, AutomationBench-AA (versions and marking) | https://artificialanalysis.ai/evaluations/automationbench-aa | opened 2026-12-25
  - Artificial Analysis, Terminal-Bench 4.1 (tasks and marking) | https://artificialanalysis.ai/evaluations/terminalbench-4-1 | opened 2026-12-25
---

Your boss forwards a release post with one line: "New open model beats Opus at a tenth of the price. Should we switch?" The post says `35B-A3B`, `FP8`, "Context Length: 1,048,576" and "$0.06 Per 1M tokens". Its chart shows 21.2 on Terminal Bench 4.1. Someone in the meeting says it is state of the art. What was actually claimed?

**A release announcement is a list of claims about a few standard quantities. Each one can be turned into a number or a question you can check.** In this lesson you do that to a real release from this month, with arithmetic, and end with a reply to that boss.

## Predict

The model is called `Qwen4-35B-A3B`. The "35B" is its number of [[parameters|parameter]]: 35 billion. The main download stores each parameter in 16 bits, which is 2 bytes.

<predict-q id="p-size" kind="number" answer="70" tolerance="1">

How big do you expect the download to be, in GB? (1 GB is a billion bytes.)

<div slot="reveal">

**70 GB** is the right arithmetic: 35 billion × 2 bytes.

The real download is **113.6 GB**.

The model card explains it: "Number of Parameters: 35B with 3B activated, plus 20B n-gram embedding and 2B MTP". That is 57 billion stored numbers, and 57 × 2 = 114.

The name was a claim. The file size was a check, and it sent you back to a line you would have skipped.

</div>
</predict-q>

## Play

The box holds real lines from the release. Every term the decoder knows is underlined.

<claim-decoder id="cd"></claim-decoder>

Three things to try:

1. Select **35B**, then **A3B**. Each opens a meaning and a live sum. Set the memory box to your own machine.
2. Select **21.2**. Put 66 in "Tasks in the test". No count of tasks appears until you tick "Each task is pass or fail".
3. In the text, change `Q4_K_M` to `Q9_Z`. It says **not recognised**. The decoder never guesses, and neither should you.

The prices work the same way, with your own traffic. The decoder reads only common wordings: on a whole pasted card it misses claims and marks plain capitals such as `README` as not recognised.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 236" role="img" aria-label="The name Qwen4-35B-A3B taken apart: Qwen4 is the family, 35B is the total parameters, A3B is the parameters active for one token.">
  <text x="14" y="40" font-size="25">Qwen4-35B-A3B</text>
  <path class="ink" d="M40 50 L40 84"/>
  <text x="14" y="106" font-size="18">family</text>
  <path class="ink" d="M118 50 L118 124"/>
  <text x="80" y="146" font-size="18">35 billion</text>
  <text x="80" y="168" font-size="18">parameters</text>
  <path class="ink hl" d="M196 50 L196 84"/>
  <text x="170" y="106" font-size="18">A = active:</text>
  <text x="170" y="128" font-size="18">3 billion used</text>
  <text x="170" y="150" font-size="18">per token</text>
  <text x="14" y="216" font-size="16" class="soft">B = billion · M = million · K = thousand</text>
</svg>
</figure>

A sum is not the end of a claim. Select **21.2** again and press play. The player stops twice to ask you something.

<flow-player flow="claim-questions" input-from="#cd" title="One claim, six questions"></flow-player>

## The idea

### Five quantities, and a licence

Almost every line of a release post is about one of these.

**Size: how many parameters.**

<catch-up id="parameters">

In this lesson: "35B" means 35 billion of those numbers. Stored at 2 bytes each, they are a 70 GB file.

</catch-up>

Many models give two counts, because of a design called [[mixture of experts|mixture-of-experts]]: the model holds many small sub-networks and uses a few for each token. "35B-A3B" means 35 billion in total and 3 billion active per token. A **dense** model has one count, because every parameter works on every token. [Mixture of experts](#/l/4-architectures/mixture-of-experts) builds one.

<predict-q id="p-active" kind="choice">

What does the **3B** mostly predict?

- How much memory you need
- <span data-correct>How much work each token takes, so speed and running cost</span>
- How good the answers are

<div slot="reveal">

**Work per token.** Memory follows the total: everything must be loaded, because any expert may be needed next. Speed follows the active part. A mixture of experts pays in memory and saves on work per token. Neither count says how good the answers are.

</div>
</predict-q>

**Precision: how many bits per parameter.** `BF16`, `FP8` and `Q4_K_M` mean 16, 8 and about 4.5 bits each. Storing parameters in fewer bits is called [[quantization]]. The file shrinks and the answers can get worse.

**Score: a benchmark.** A [[benchmark]] is a fixed set of test tasks with a way to mark them. A score is often the share of tasks passed, but not always: some benchmarks give partial credit for a half-done task, and some report a rating. So "21.2" is not a fact until you know the test's size, its version and how it marks.

**Context: how many tokens fit.**

<catch-up id="token">

In this lesson: "1M context" is one million tokens, and the price "$0.06 per 1M tokens" is for one million tokens of input.

</catch-up>

The card says "Context Length: 1,048,576 natively": the most tokens the model can work with at once, input and output together.

**Price: dollars per million tokens**, one price for input and one for output.

**Licence: what you may do with the weights.** Here: `license: apache-2.0`, which allows commercial use.

<figure class="hand-note">
<svg viewBox="0 0 440 204" role="img" aria-label="A common mistake crossed out: 35B means a 70 GB file. The right version: ask what is in the file. 35 plus 20 plus 2 is 57 billion, times 2 bytes, is 114 GB.">
  <text x="14" y="36" font-size="21">"35B, so a 70 GB file"</text>
  <path class="ink no" d="M8 31 L232 23"/>
  <text x="246" y="36" font-size="17" class="soft">the name is not the file</text>
  <path class="ink" d="M44 50 L44 76 M37 68 L44 78 L51 68"/>
  <text x="14" y="108" font-size="21">what is stored?  35 + 20 + 2 = 57B</text>
  <text x="14" y="142" font-size="21">57B × 2 bytes = 114 GB</text>
  <path class="ink hl" d="M12 152 Q120 160 248 151"/>
  <text x="14" y="186" font-size="17" class="soft">real file: 113.6 GB. the sum and the file agree.</text>
</svg>
</figure>

### Six questions for any claim

The flow put one claim through six questions. They work on any line of a post:

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="Six questions for any claim: of what, measured how, by whom, against what, at what price, so what for me.">
  <text x="14" y="30" font-size="20">a claim →</text>
  <text x="30" y="64" font-size="20">1. of what?</text>
  <text x="30" y="94" font-size="20">2. measured how?</text>
  <text x="30" y="124" font-size="20">3. by whom?</text>
  <text x="30" y="154" font-size="20">4. against what?</text>
  <text x="30" y="184" font-size="20">5. at what price?</text>
  <text x="30" y="214" font-size="20">6. so what for me?</text>
  <path class="ink hl" d="M26 222 Q110 230 214 221"/>
  <text x="14" y="244" font-size="16" class="soft">an empty answer is a question to ask</text>
</svg>
</figure>

**Of what? Measured how? By whom? Against what? At what price? So what for me?**

It is code review for a sentence: "the tests pass" makes you ask which tests, on which commit. The comparison stops here: a test suite you can rerun. Most model claims you can only ask about.

### The same questions in a meeting

A line you will hear. Pick the reply that turns it into something checkable.

<predict-q id="m-sota" kind="choice">

"It's **state of the art** on coding."

- "Great, let's switch."
- <span data-correct>"On which benchmark and version, and who ran it?"</span>
- "State of the art means the biggest model, right?"

<div slot="reveal">

"State of the art" means the best published score on one named test, on one date. This release's chart compares the model with three others that the vendor picked. Claude, GPT and Gemini are not in it. Go deeper has eleven such words, with a question for each.

</div>
</predict-q>

## Code along

Three steps. Fill the gaps marked `____` and press **Run**. An error that names `NoneType` means a gap is still empty. The real numbers were read on 25 December 2026.

### Step 1: a parameter count becomes gigabytes

Write the sum from Predict as a function. Then count everything the card's line says is stored. One of its four numbers is not added.

<py-cell id="s1-weights" title="Step 1 · weight_gb">
<script type="text/x-python" data-part="starter">
def weight_gb(params, bits):
    """Size of the weights in GB. 1 GB is 1,000,000,000 bytes, as on a download page."""
    return ____                      # parameters, times bits each, as bytes, as GB

name_says = 35e9                     # the "35B" in the name. 35e9 is Python for 35 billion
print(f"the name, at 16 bits:  {weight_gb(name_says, 16):6.1f} GB")
print(f"the real download:      113.6 GB")

# The model card: "35B with 3B activated, plus 20B n-gram embedding and 2B MTP"
card_says = ____                     # every parameter that is stored, from that line
print(f"the card, at 16 bits:  {weight_gb(card_says, 16):6.1f} GB")

real = {"BF16": 113.6, "FP8": 60.2, "Q4_K_M": 32.9}     # GB: three real downloads of this model
for label, bits in [("BF16", 16), ("FP8", 8), ("Q4_K_M", 4.5)]:
    print(f"{label:7} predicted {weight_gb(card_says, bits):6.1f} GB   real {real[label]:6.1f} GB")
</script>
<script type="text/x-python" data-part="solution">
def weight_gb(params, bits):
    """Size of the weights in GB. 1 GB is 1,000,000,000 bytes, as on a download page."""
    return params * bits / 8 / 1e9   # parameters, times bits each, as bytes, as GB

name_says = 35e9                     # the "35B" in the name. 35e9 is Python for 35 billion
print(f"the name, at 16 bits:  {weight_gb(name_says, 16):6.1f} GB")
print(f"the real download:      113.6 GB")

# The model card: "35B with 3B activated, plus 20B n-gram embedding and 2B MTP"
card_says = (35 + 20 + 2) * 1e9      # every parameter that is stored, from that line
print(f"the card, at 16 bits:  {weight_gb(card_says, 16):6.1f} GB")

real = {"BF16": 113.6, "FP8": 60.2, "Q4_K_M": 32.9}     # GB: three real downloads of this model
for label, bits in [("BF16", 16), ("FP8", 8), ("Q4_K_M", 4.5)]:
    print(f"{label:7} predicted {weight_gb(card_says, bits):6.1f} GB   real {real[label]:6.1f} GB")
</script>
<script type="text/x-python" data-part="check">
_g = weight_gb(1e9, 8)
assert isinstance(_g, (int, float)), f"weight_gb should return a number of GB. It returned {_g!r}."
assert abs(_g - 8.0) > 1e-9, "weight_gb(1e9, 8) returned 8.0. That is gigabits. A byte is 8 bits: divide by 8."
assert abs(_g - 1e9) > 1, "weight_gb(1e9, 8) returned a billion. That is bytes. Divide by 1e9 to get GB."
assert abs(_g - 0.931) > 0.001, "weight_gb(1e9, 8) returned 0.931. You divided by 1024 three times, which gives GiB. Download pages count 1 GB as 1,000,000,000 bytes: divide by 1e9."
assert not (abs(_g - 1.0) < 1e-9 and abs(weight_gb(2e9, 16) - 1.0) < 1e-9), "weight_gb(2e9, 16) returned 1.0, but 2 billion parameters at 2 bytes each are 4 GB. bits and 8 are the wrong way round: multiply by bits, divide by 8."
assert abs(_g - 1.0) < 1e-9 and abs(weight_gb(2e9, 16) - 4.0) < 1e-9, f"A billion parameters at 8 bits each is a billion bytes, which is 1 GB. weight_gb(1e9, 8) returned {_g!r}. Use params * bits / 8 / 1e9."
assert isinstance(card_says, (int, float)), f"card_says should be a number of parameters. You have {card_says!r}."
assert card_says > 1e6, f"card_says is {card_says!r}. The card counts in billions: write 57 billion as 57e9."
assert abs(card_says - 35e9) > 1, "card_says is 35 billion. That is the name again. The card says 'plus 20B n-gram embedding and 2B MTP': add them."
assert abs(card_says - 60e9) > 1, "card_says is 60 billion. You added the 3B. '35B with 3B activated' means 3 of the 35 are active at a time. They are already counted."
assert abs(card_says - 55e9) > 1, "card_says is 55 billion. The 2B MTP part is stored in the file too."
assert abs(card_says - 57e9) < 1, f"The card's line adds up to 35 + 20 + 2 = 57 billion stored parameters. You have {card_says!r}."
</script>
<div data-hint>Bytes are <code>params * bits / 8</code>. A GB is <code>1e9</code> bytes.</div>
<div data-hint>"35B with 3B activated" is one number, 35. Then "plus 20B" and "2B": <code>(35 + 20 + 2) * 1e9</code>.</div>
</py-cell>

The card predicts 114.0 GB and the file is 113.6. The same function sizes every build: 57.0 against a real 60.2 for `FP8`, where some parts are kept at 16 bits, and 32.1 against 32.9 for `Q4_K_M`. Those files leave out the MTP part, so that close match is partly luck.

The two extra parts: the "n-gram embedding" is a lookup table of 20 billion numbers, and "MTP" drafts tokens ahead to speed up writing.

### Step 2: a gap in points becomes a count of tasks

A score hides the size of the test. When every task is pass or fail, one point is one task in a hundred, so a gap in points is a count of tasks. Write that function.

<py-cell id="s2-gap" title="Step 2 · questions_in_gap">
<script type="text/x-python" data-part="starter">
def questions_in_gap(n_questions, score_a, score_b):
    """On a pass-or-fail test, how many questions is score_a ahead of score_b? Scores are in percent."""
    if n_questions is None:
        return None                         # the claim did not say how big the test is
    return round(____)

# SWE-bench Verified has 500 problems, each passed or failed. Its best score rose from 74.9% to 80.9% in six months.
print("six months of progress:", questions_in_gap(500, 80.9, 74.9), "problems")

# The card's chart: Terminal Bench 4.1, 21.2 for the new model, 24.2 for the older Qwen3.8-Flash-Next.
print("from the card, which gives no size:", questions_in_gap(None, 21.2, 24.2))
# The tester's own page: 66 tasks, each pass or fail.
print("with the tester's 66 tasks:", questions_in_gap(66, 21.2, 24.2), "tasks")
</script>
<script type="text/x-python" data-part="solution">
def questions_in_gap(n_questions, score_a, score_b):
    """On a pass-or-fail test, how many questions is score_a ahead of score_b? Scores are in percent."""
    if n_questions is None:
        return None                         # the claim did not say how big the test is
    return round(n_questions * (score_a - score_b) / 100)

# SWE-bench Verified has 500 problems, each passed or failed. Its best score rose from 74.9% to 80.9% in six months.
print("six months of progress:", questions_in_gap(500, 80.9, 74.9), "problems")

# The card's chart: Terminal Bench 4.1, 21.2 for the new model, 24.2 for the older Qwen3.8-Flash-Next.
print("from the card, which gives no size:", questions_in_gap(None, 21.2, 24.2))
# The tester's own page: 66 tasks, each pass or fail.
print("with the tester's 66 tasks:", questions_in_gap(66, 21.2, 24.2), "tasks")
</script>
<script type="text/x-python" data-part="check">
_q = questions_in_gap(200, 60, 50)
assert isinstance(_q, int), f"questions_in_gap should return a whole number of questions. It returned {_q!r}."
assert _q != 2000, "questions_in_gap(200, 60, 50) returned 2,000: more questions than the test has. A point is one question in a hundred, so divide by 100."
assert _q != 120, "questions_in_gap(200, 60, 50) returned 120. That is how many questions the first model got right. The gap is score_a - score_b."
assert _q != 240, "questions_in_gap(200, 60, 50) returned 240. You divided the scores. Subtract them: a gap in points is score_a - score_b."
assert _q != -20, "questions_in_gap(200, 60, 50) returned -20. The first model is ahead, so the answer is positive: score_a - score_b, not the other way round."
assert _q == 20, f"60% and 50% of 200 questions are 120 and 100, so the gap is 20 questions. You returned {_q!r}. Use n_questions * (score_a - score_b) / 100."
assert questions_in_gap(500, 80.9, 74.9) == 30, f"6 points on 500 problems is 30 problems. You returned {questions_in_gap(500, 80.9, 74.9)!r}."
assert questions_in_gap(66, 21.2, 24.2) != 2, "questions_in_gap(66, 21.2, 24.2) returned 2. The new model scored lower, so the answer must be negative: -2. Do not use abs(). The sign says who is behind."
assert questions_in_gap(66, 21.2, 24.2) == -2, f"3 points behind on 66 tasks is 1.98 tasks behind, which rounds to -2. You returned {questions_in_gap(66, 21.2, 24.2)!r}."
assert questions_in_gap(None, 21.2, 24.2) is None, "When the size of the test is unknown the answer must stay None. Keep the first two lines of the function."
</script>
<div data-hint>A gap in points is <code>score_a - score_b</code>. It is negative when the first model is behind.</div>
<div data-hint>A point is one question in a hundred: <code>n_questions * (score_a - score_b) / 100</code>.</div>
</py-cell>

Six months of progress on a famous benchmark was 30 problems. The card gives no size, so its honest output is `None`. The answer was one click away: the tester the card cites, Artificial Analysis, says Terminal Bench 4.1 has 66 tasks, each pass or fail, each run three times.

So the last line is `-2`: the new model is **behind** the older one, by about 2 tasks. That is a small gap. The tester's page shows 21.7 today, not the card's 21.2. By our sum that is one more passed attempt out of 66 × 3 = 198.

### Step 3: what a claim leaves out

Make the questions a function. A claim is a dict, and a field that is absent, `None` or empty is a question to ask. Two new words: the [[harness]] is the program around the model that runs the test, with its tools and time limits. The effort setting is how hard the model was told to think.

<py-cell id="s3-missing" title="Step 3 · missing">
<script type="text/x-python" data-part="starter">
QUESTIONS = {
    "benchmark":     "Which benchmark, and which version?",
    "n_questions":   "How many questions or tasks is that?",
    "setting":       "At which effort setting, and with which harness?",
    "measured_by":   "Who ran it: the vendor, or someone independent?",
    "compared_with": "Compared with which model, measured the same way?",
    "price":         "At what price, per million tokens in and out?",
    "licence":       "Under which licence, or is it API only?",
}

def missing(claim):
    asks = []
    for field, question in QUESTIONS.items():
        if ____:                           # the field is absent, or it is there but None or empty
            asks.append(question)
    return asks

qwen = {"benchmark": "Terminal Bench 4.1", "n_questions": None, "setting": None,
        "measured_by": "Artificial Analysis, cited by the vendor",
        "compared_with": "Qwen3.8-Flash-Next 24.2, Qwen3.8-27B 5.6, Inkling2 Mini 5.6",
        "price": "$0.06 in, $0.36 out on Qwen Cloud", "licence": "Apache-2.0"}
forwarded = {"compared_with": "Opus"}      # "New open model beats Opus at a tenth of the price"

for label, claim in [("the card's chart", qwen), ("the forwarded post", forwarded)]:
    print(label)
    for question in missing(claim):
        print("   ?", question)
</script>
<script type="text/x-python" data-part="solution">
QUESTIONS = {
    "benchmark":     "Which benchmark, and which version?",
    "n_questions":   "How many questions or tasks is that?",
    "setting":       "At which effort setting, and with which harness?",
    "measured_by":   "Who ran it: the vendor, or someone independent?",
    "compared_with": "Compared with which model, measured the same way?",
    "price":         "At what price, per million tokens in and out?",
    "licence":       "Under which licence, or is it API only?",
}

def missing(claim):
    asks = []
    for field, question in QUESTIONS.items():
        if not claim.get(field):           # the field is absent, or it is there but None or empty
            asks.append(question)
    return asks

qwen = {"benchmark": "Terminal Bench 4.1", "n_questions": None, "setting": None,
        "measured_by": "Artificial Analysis, cited by the vendor",
        "compared_with": "Qwen3.8-Flash-Next 24.2, Qwen3.8-27B 5.6, Inkling2 Mini 5.6",
        "price": "$0.06 in, $0.36 out on Qwen Cloud", "licence": "Apache-2.0"}
forwarded = {"compared_with": "Opus"}      # "New open model beats Opus at a tenth of the price"

for label, claim in [("the card's chart", qwen), ("the forwarded post", forwarded)]:
    print(label)
    for question in missing(claim):
        print("   ?", question)
</script>
<script type="text/x-python" data-part="check">
_m = missing({})
assert isinstance(_m, list), f"missing should return a list of questions. It returned {_m!r}."
assert len(_m) == 7, f"An empty claim answers nothing, so all 7 questions come back. You returned {len(_m)}."
assert all(q in QUESTIONS.values() for q in _m), f"Return the questions, not the field names. You returned {_m!r}. Append question, not field."
_m2 = missing({"benchmark": "X", "price": None, "licence": ""})
assert QUESTIONS["price"] in _m2, "A claim with price None still got through. 'field not in claim' is not enough: the field is there and holds nothing. Use: not claim.get(field)."
assert QUESTIONS["licence"] in _m2, "A claim with an empty licence, '', got through. Treat an empty value as missing: not claim.get(field)."
assert QUESTIONS["benchmark"] not in _m2, "The claim names its benchmark, so that question should not come back. Did you turn the test round?"
assert len(_m2) == 6, f"That claim answers one question out of 7, so 6 come back. You returned {len(_m2)}."
assert len(missing(qwen)) == 2 and len(missing(forwarded)) == 6, f"The card's chart should leave 2 questions and the forwarded post 6. You have {len(missing(qwen))} and {len(missing(forwarded))}."
</script>
<div data-hint><code>claim.get(field)</code> gives <code>None</code> when the field is absent, and the stored value when it is there.</div>
<div data-hint><code>None</code> and <code>""</code> both count as false, so the test is <code>not claim.get(field)</code>.</div>
</py-cell>

The card's chart leaves two questions: how many tasks, and at which setting. The boss's line leaves six. It names only what it compares with, and not even which Opus.

Now answer the boss. The forwarded post is the release you have been decoding.

<predict-q id="p-reply" kind="choice">

"New open model beats Opus at a tenth of the price. Should we switch?" Which reply do you send?

- "Yes. It is a 35B model, so the 4-bit build is under 20 GB and fits our 24 GB GPU. At a tenth of the price it pays for itself."
- <span data-correct>"I can't tell yet. Its chart has no Opus in it, so 'beats' names no benchmark, version or tester. I checked what is public: the 4-bit build is 33 GB and the licence is Apache 2.0. Let's run both on twenty of our own tasks and compare the cost per solved task."</span>
- "No. Its chart says 21.2 on Terminal Bench 4.1 and the Opus post says 73.0, so it is 52 points worse. Cheap does not make up for that."

<div slot="reveal">

The second reply says **what is missing, what I checked and what I propose.** The first sized the model from its name: step 1 gave 32.9 GB for the real 4-bit files. The third subtracts two scores from two posts, and nothing says one tester and one harness produced both.

</div>
</predict-q>

## Break it

<break-it id="b1">

**Experiment 1: "4-bit makes it fit."** Your GPU has 16 GB of memory.

<predict-q id="b1-p" kind="choice">

Does the `Q4_K_M` build of this "35B" model fit in 16 GB?

- Yes, easily: 4 bits is a quarter of 16
- Just about
- <span data-correct>No. It is about twice too big</span>

</predict-q>

<py-cell id="b1-cell" needs="s1-weights">
<script type="text/x-python" data-part="starter">
# weight_gb comes from step 1.
stored = 57e9                    # second run: 35e9, what the name says
memory_gb = 16
for label, bits in [("BF16", 16), ("FP8", 8), ("Q4_K_M", 4.5)]:
    gb = weight_gb(stored, bits)
    print(f"{label:7} {gb:6.1f} GB   {'fits' if gb <= memory_gb else 'does not fit'}")
print(f"bits per weight that would fit: {memory_gb * 1e9 * 8 / stored:.2f}")
</script>
</py-cell>

<div slot="why">

None fits. `Q4_K_M` needs 32.1 GB by the sum, and the real file is 32.9 GB. To fit 57 billion numbers into 16 GB, each would get 2.25 bits.

Change `stored` to `35e9` and run again. Even the name's own count gives 19.7 GB. A label tells you the bits. It does not tell you that the result fits your machine. Multiply first.

The sum leaves two things out: the memory your text needs, and where each part must live. One build's notes say the 20-billion table is read from disk when needed. Read the notes of the build you plan to run.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: check a score against its source.** The card's chart also shows AutomationBench-AA: 57.9 for the new model, 55.9 for the older Qwen3.8-Flash-Next. A footnote says the scores are cited from Artificial Analysis. So open that tester's own pages.

<predict-q id="b2-p" kind="choice">

What do the tester's pages show today for the same two models on AutomationBench-AA?

- The same two numbers
- Other numbers, and the new model still leads
- <span data-correct>The older model leads</span>

</predict-q>

<py-cell id="b2-cell">
<script type="text/x-python" data-part="starter">
# AutomationBench-AA: the new model against Qwen3.8-Flash-Next. One tester, two places.
card  = {"version": None,   "new": 57.9, "old": 55.9}     # the model card's chart. It gives no version
today = {"version": "v1.5", "new": 49.1, "old": 54.8}     # the tester's own pages, 25 December 2026

for label, page in [("card ", card), ("today", today)]:
    gap = page["new"] - page["old"]
    word = "ahead" if gap > 0 else "behind"
    print(f"{label}  version {str(page['version']):5}  new model {word} by {abs(gap):.1f} points")

same_test = card["version"] is not None and card["version"] == today["version"]
print("same version, so the two can be compared:", same_test)
</script>
</py-cell>

<div slot="why">

One benchmark name, one tester, the same two models, and the ranking is reversed: ahead by 2.0 on the card, behind by 5.7 on the tester's pages.

What changed is the test. The tester says version 1.5 "now runs 100 private tasks three times each, instead of 657 tasks once". It also gives partial credit: a task scores "the share of its objectives the model completes". So step 2's function does not apply to it.

The card gives no version. That its numbers are from the earlier version, 1.0.6, is our inference: no page says so.

Neither number need be false. They are two tests under one name, like a load test whose workload changed between runs. **A score without its version is not a claim you can check.**

</div>
</break-it>

## In real models

What lasts, whatever is released next month:

**Open releases can be checked. Closed releases can only be asked about.** With open weights there is a file, and a file has a size, a licence and a list of parts. You checked a name against 113.6 GB today. Anthropic's post for Claude Opus 5.6, decoded below, gives a price and scores, and no size.

**The vendor chooses the comparison.** Every chart has a "compared with" row, and the vendor filled it. The Qwen card compares the new model with two older Qwen models and one model called Inkling2 Mini. Claude, GPT and Gemini are not in its chart.

**The same name in two places is not the same measurement.** Both releases below report Terminal Bench 4.1. One score is cited from an independent tester. The other post does not say who ran that row. Do not subtract two numbers unless one source ran both, in one harness, on one version. Experiment 2 showed what a version alone can do.

**Names are compressed claims.** `35B-A3B`, `FP8`, `Q4_K_M`, `1M`: each is a number with a unit you now know. If you cannot name the unit, you have not understood the claim yet.

<right-now checked="2026-12-25">

**The open release decoded in this lesson: Qwen4-35B-A3B** (Hugging Face repository created 3 December 2026). All rows are what the pages say today.

| Quantity | What is stated | Where |
|---|---|---|
| Parameters | "35B with 3B activated, plus 20B n-gram embedding and 2B MTP" | model card |
| The same, in the launch post | "~35B main parameters and ~3.8B active parameters per token and ~20.5B Per-Layer N-gram Embedding (PLE) parameters (~56B total)" | Hugging Face blog, 4 December 2026 |
| The same, on the price page | "a total of 35 billion parameters—of which approximately 3 billion are activated per step" | Qwen Cloud |
| Parameters in the file | 56,823,261,843, in 113,646,872,640 bytes (16 bits each) | Hugging Face API |
| `FP8` build | 60,173,121,247 bytes. 53.5 billion parameters at 8 bits, 3.3 billion kept at 16 | Hugging Face API |
| `Q4_K_M` build | three files, 32.9 GB together | ggml-org repository |
| Context | "Context Length: 1,048,576 natively." On the hosted API: "Context 1M", "Max Input 991K", "Max Output 128K". With thinking on: "Max Input (Thinking) 983K", "Max Output (Thinking) 256K" | model card, Qwen Cloud |
| Price, hosted | Input "$0.06 Per 1M tokens", output "$0.36 Per 1M tokens" | Qwen Cloud |
| Licence | `license: apache-2.0` | model card |
| Scores | A chart of twelve benchmarks against Qwen3.8-Flash-Next, Qwen3.8-27B and Inkling2 Mini. For example Terminal Bench 4.1 21.2, 24.2, 5.6, 5.6, and AutomationBench-AA 57.9, 55.9, 48.2, 41.8 | model card |
| Who measured | Four benchmarks: "Scores are cited from Artificial Analysis". One: "cited from the Mercor leaderboard". One, Work360: "Our built-in benchmark" | model card footnotes |
| Not stated | The number of tasks in any benchmark. The version of AutomationBench-AA. The effort setting used for the scores. | model card |
| The same scores, on the tester's pages today | Terminal-Bench 4.1: 21.7% for this model at its highest effort setting, 24.2% for Flash-Next. AutomationBench-AA v1.5: 49.1% for this model at its highest effort setting, 54.8% for Flash-Next | Artificial Analysis |
| Size and marking of the tests | Terminal-Bench 4.1: 66 tasks, pass or fail, three runs each. AutomationBench-AA v1.5: 100 tasks, three runs each, partial credit. Version 1.0.6 ran 657 tasks once | Artificial Analysis |

Three pages, three wordings of the size: 35B plus 22B more (card), about 56B (launch post), 35 billion with no mention of the rest (price page). The active count is "3B" on the card and "~3.8B" in the launch post. Only the file settles the total.

The card and the tester disagree on AutomationBench-AA, and the card gives no version. That the card's 57.9 is from version 1.0.6 is inferred. <claim-tag kind="inferred"></claim-tag>

**A closed release, decoded the same way: Claude Opus 5.6** (Anthropic's post, 21 December 2026).

| Quantity | What the vendor gives | |
|---|---|---|
| Parameters | Nothing | <claim-tag kind="not-public"></claim-tag> |
| Bits per weight, file size | Nothing. There is no file to download | <claim-tag kind="not-public"></claim-tag> |
| Context | Not in the post. The models page says "1M tokens", with a max output of "128K tokens" | <claim-tag kind="documented"></claim-tag> |
| Price | "Opus 5.6 costs $4 per million input tokens and $20 per million output tokens" | <claim-tag kind="documented"></claim-tag> |
| Scores | A table. Terminal-Bench 4.1: 73.0% for Opus 5.6, 67.3% for GPT-6.3 Astra, 65.2% for Gemini 4 Neon | <claim-tag kind="documented"></claim-tag> |
| Setting | "Unless otherwise noted, scores are at each model’s highest effort setting where reported." | <claim-tag kind="documented"></claim-tag> |
| Who measured | Said for some rows: two are labelled "AA", one "Internal benchmark", and one is "from our own runs". Not said for Terminal-Bench 4.1. For details the post points to its system card | <claim-tag kind="documented"></claim-tag> |
| Number of tasks | Not in the post | <claim-tag kind="not-public"></claim-tag> |
| Licence | No weights are released. The model is used through the API and apps | <claim-tag kind="inferred"></claim-tag> |
| Training data and compute | Nothing | <claim-tag kind="not-public"></claim-tag> |

"Not public" here means not in the post or on the models page. We did not read the system card for this lesson.

**Read the two together.** Per token, the hosted Qwen model costs 67 times less for input than Opus 5.6 ($0.06 against $4) and 56 times less for output ($0.36 against $20). On the one benchmark both pages share, Terminal Bench 4.1, the pages show 21.2 and 73.0%. We cannot tell whether one tester, one harness and one setting produced both, so do not subtract them. One source did run both: [Artificial Analysis](https://artificialanalysis.ai/evaluations/terminalbench-4-1) shows 74% for Opus 5.6 (max effort) and 22% for Qwen4-35B-A3B (xhigh effort) today, with the same harness, mini-swe-agent. That is a gap you can read. It is still not your task. So the question is: has anyone run both models on your kind of work, and what did each solved task cost?

Sources: [Qwen4-35B-A3B model card](https://huggingface.co/Qwen/Qwen4-35B-A3B) · [its files](https://huggingface.co/Qwen/Qwen4-35B-A3B/tree/main) · [Hugging Face API record](https://huggingface.co/api/models/Qwen/Qwen4-35B-A3B) · [FP8 build, API record](https://huggingface.co/api/models/Qwen/Qwen4-35B-A3B-FP8) · [Hugging Face launch post](https://huggingface.co/blog/qwen4) · [Qwen Cloud model page](https://www.qwencloud.com/models/qwen4-35b-a3b) · [ggml-org GGUF build](https://huggingface.co/ggml-org/Qwen4-35B-A3B-GGUF) · [Anthropic: Opus 5.6 and Sonnet 5.6](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6) · [Anthropic models overview](https://platform.claude.com/docs/en/models/overview) · Artificial Analysis: [Qwen4-35B-A3B](https://artificialanalysis.ai/models/qwen4-35b-a3b), [Qwen3.8-Flash-Next](https://artificialanalysis.ai/models/qwen3-8-flash-next), [AutomationBench-AA](https://artificialanalysis.ai/evaluations/automationbench-aa), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1)

</right-now>

**What to do with this as an engineer**

1. Before a meeting about a model, write its five quantities and its licence on one line. Leave a blank where the post is silent. The blanks are your questions.
2. For an open model, open the file list. Add up the sizes and compare with your memory before anyone promises that it runs on a laptop.
3. For any score, ask which version, how many tasks, how they are marked, at which setting, and who ran it. Then ask for the same run on the model you use today.
4. Never decide from a public benchmark alone. Run both models on twenty of your own real tasks. Module 11 builds that test properly.
5. Compare price per solved task, not price per token. [Tokens and cost](#/l/0-start/tokens-and-cost) has the sum.

There is no "In the wild" card for this lesson. We found no company's own account, with numbers, of how it reads release claims before choosing a model.

## Go deeper

### Eleven loose words, and what to ask back

Each of these is used in meetings as if it were a measurement. None is one until somebody answers the question beside it. Try two lines first.

<predict-q id="m-open" kind="choice">

"And it's **open source**, so we can ship it."

- "Yes, open means free to use."
- <span data-correct>"Which licence? Can we download the weights and use them commercially?"</span>
- "Open source models are less safe."

<div slot="reveal">

"Open" is used for three things: weights you can download, a licence that allows commercial use, and published training code and data. Apache 2.0, this release's licence, allows commercial use. Read the licence line, not the adjective.

</div>
</predict-q>

<catch-up id="training-vs-inference">

In this lesson: "fine-tuned" claims that training changed the weights. Putting your documents in the prompt changes nothing in the model.

</catch-up>

<predict-q id="m-tuned" kind="choice">

"We **fine-tuned it on our data**, so it's **grounded** and **hallucination-free**."

- "Then we don't need to test it."
- "Fine-tuning always removes made-up answers."
- <span data-correct>"Did training change the weights, or are documents put in the prompt? And how many answers were checked, and how many were wrong?"</span>

<div slot="reveal">

"Fine-tuned" is sometimes used for "we added documents to the prompt", which is not training. "Grounded" means tied to sources: ask which. "Hallucination-free" is a measurement nobody showed you: ask for the count.

</div>
</predict-q>

**"State of the art."** Best published score on one test on one date. *Ask:* on which benchmark, which version, measured by whom, when?

**"Open source."** May mean downloadable weights, a permissive licence, or published training code and data. *Ask:* which licence? Can we download the weights and use them commercially?

**"1M context."** The window holds input and output together. On Qwen Cloud the same model has "Context 1M" and "Max Input 991K". *Ask:* what is the largest input, and what does one full window cost? At $0.06 per million tokens a full window is about 6 cents. At $4 it is $4, on every request.

**"Agentic."** The model is run in a loop with tools, as in [An agent in 40 lines](#/l/0-start/agent-loop-in-40-lines). *Ask:* which tools, in which harness, for how many steps, and how often does a run finish correctly?

**"Reasoning."** The model writes hidden tokens before it answers. They are billed and they take time. [Kinds of models](#/l/0-start/kinds-of-models) explains them. *Ask:* at which effort setting, and how many hidden tokens does that add?

**"Fine-tuned on our data."** Should mean that training changed the weights. It is sometimes used when documents were added to the prompt. *Ask:* were the weights changed? Tested on what, before and after?

**"RAG."** Retrieval-augmented generation: search your documents, put the best passages in the prompt, then let the model answer. Module 9 builds it. *Ask:* what is searched, and how often is the right passage among the results?

**"Grounded."** Answers are tied to sources. *Ask:* which sources, does each answer show them, and who checks that the source really says so?

**"Hallucination-free."** A [[hallucination]] is fluent text that no source supports. No model is free of them. *Ask:* measured on which questions, how many, and how many were wrong?

**"Faster."** *Ask:* time until the first token, or tokens per second? On which hardware, under what load, compared with what?

**"Cheaper."** *Ask:* per token, or per finished task? At which effort setting, counting how many retries?

Write the matcher. It takes a sentence and returns the questions for every loose phrase in it. If it knows none of the words, it must say so.

<py-cell id="d1-askback" title="Exercise · ask_back">
<script type="text/x-python" data-part="starter">
ASK_BACK = {
    "state of the art":   "On which benchmark, which version, measured by whom, on what date?",
    "open source":        "Which licence? Are the weights downloadable, and may we use them commercially?",
    "1m context":         "Is that input and output together? What is the largest input, and what does a full window cost?",
    "agentic":            "Which tools, in which harness, for how many steps, and how often does a run finish correctly?",
    "reasoning":          "Which effort setting? How many hidden tokens does it add to the bill and to the wait?",
    "fine-tuned":         "Were the weights changed by training, or were documents put in the prompt? Tested on what, before and after?",
    "rag":                "What is searched, how, and how often is the right passage among the results?",
    "grounded":           "Grounded in which sources? Does each answer show them, and who checks that the source says so?",
    "hallucination-free": "Measured on which questions? How many, and how many were wrong?",
    "faster":             "Time to the first token, or tokens per second? On which hardware, at which load, against what?",
    "cheaper":            "Per token or per finished task? At which effort setting, with how many retries?",
}

def ask_back(sentence):
    text = ____                               # the phrases are lower case. Make the sentence match
    asks = [question for phrase, question in ASK_BACK.items() if ____]
    return asks or ____                       # nothing matched: say so. Never guess

for s in ["It is State of the Art and open source.",
          "Faster, cheaper, hallucination-free RAG.",
          "It is basically AGI."]:
    print(s)
    for q in ask_back(s):
        print("   ?", q)
</script>
<script type="text/x-python" data-part="solution">
ASK_BACK = {
    "state of the art":   "On which benchmark, which version, measured by whom, on what date?",
    "open source":        "Which licence? Are the weights downloadable, and may we use them commercially?",
    "1m context":         "Is that input and output together? What is the largest input, and what does a full window cost?",
    "agentic":            "Which tools, in which harness, for how many steps, and how often does a run finish correctly?",
    "reasoning":          "Which effort setting? How many hidden tokens does it add to the bill and to the wait?",
    "fine-tuned":         "Were the weights changed by training, or were documents put in the prompt? Tested on what, before and after?",
    "rag":                "What is searched, how, and how often is the right passage among the results?",
    "grounded":           "Grounded in which sources? Does each answer show them, and who checks that the source says so?",
    "hallucination-free": "Measured on which questions? How many, and how many were wrong?",
    "faster":             "Time to the first token, or tokens per second? On which hardware, at which load, against what?",
    "cheaper":            "Per token or per finished task? At which effort setting, with how many retries?",
}

def ask_back(sentence):
    text = sentence.lower()                   # the phrases are lower case. Make the sentence match
    asks = [question for phrase, question in ASK_BACK.items() if phrase in text]
    return asks or ["not recognised"]         # nothing matched: say so. Never guess

for s in ["It is State of the Art and open source.",
          "Faster, cheaper, hallucination-free RAG.",
          "It is basically AGI."]:
    print(s)
    for q in ask_back(s):
        print("   ?", q)
</script>
<script type="text/x-python" data-part="check">
_a = ask_back("It is State of the Art and open source.")
assert isinstance(_a, list), f"ask_back should return a list. It returned {_a!r}."
assert ASK_BACK["state of the art"] in _a, "'State of the Art' with capital letters was not found. Lower-case the sentence first: sentence.lower()."
assert len(_a) == 2, f"That sentence has two loose phrases, so two questions. You returned {len(_a)}."
_n = ask_back("It is basically AGI.")
assert _n != [], "A sentence with no known phrase returned an empty list. Return ['not recognised'] so the caller can tell 'nothing to ask' from 'I do not know this word'."
assert _n == ["not recognised"], f"A sentence with no known phrase should return ['not recognised']. You returned {_n!r}."
assert len(ask_back("Faster, cheaper, hallucination-free RAG.")) == 4, f"'Faster, cheaper, hallucination-free RAG.' has four loose words. You found {len(ask_back('Faster, cheaper, hallucination-free RAG.'))}."
</script>
<div data-hint><code>sentence.lower()</code>, then <code>phrase in text</code>.</div>
<div data-hint>An empty list is false in Python, so <code>asks or ["not recognised"]</code> returns the second part when nothing matched.</div>
</py-cell>

This matcher has a bug that real keyword tools share. `"rag"` is found inside "storage" and "average". Matching text is easy. Knowing what was meant is not, which is why the questions are for a person to ask.

### Total against active, in numbers

The idea said that the total sets the memory and the active count sets the work per token. Put numbers on it. Compare with a dense model from the same chart, `Qwen3.8-27B`. Decide which count sets the memory, and what share of the stored numbers one token uses.

<py-cell id="d0-active" title="Exercise · total against active" needs="s1-weights">
<script type="text/x-python" data-part="starter">
models = {
    "Qwen4-35B-A3B": {"stored": 57e9, "active": 3e9},     # mixture of experts
    "Qwen3.8-27B":   {"stored": 27e9, "active": 27e9},    # dense
}

def predict(model, bits=16):
    memory_gb = weight_gb(____, bits)     # which count decides the memory you must have?
    share = ____                          # what fraction of the stored parameters does one token use?
    return memory_gb, share

for name, m in models.items():
    memory_gb, share = predict(m)
    print(f"{name:14} memory {memory_gb:6.1f} GB   one token uses {share:6.1%} of it   ({m['active'] / 1e9:.0f}B)")
</script>
<script type="text/x-python" data-part="solution">
models = {
    "Qwen4-35B-A3B": {"stored": 57e9, "active": 3e9},     # mixture of experts
    "Qwen3.8-27B":   {"stored": 27e9, "active": 27e9},    # dense
}

def predict(model, bits=16):
    memory_gb = weight_gb(model["stored"], bits)     # which count decides the memory you must have?
    share = model["active"] / model["stored"]        # what fraction of the stored parameters does one token use?
    return memory_gb, share

for name, m in models.items():
    memory_gb, share = predict(m)
    print(f"{name:14} memory {memory_gb:6.1f} GB   one token uses {share:6.1%} of it   ({m['active'] / 1e9:.0f}B)")
</script>
<script type="text/x-python" data-part="check">
_r = predict({"stored": 8e9, "active": 2e9})
assert isinstance(_r, tuple) and len(_r) == 2, f"predict should return two values: memory_gb and share. It returned {_r!r}."
_mem, _share = _r
assert abs(_mem - 4.0) > 1e-9, "For 8 billion stored and 2 billion active, you returned 4 GB of memory. That sizes only the active part. Every stored parameter must be loaded, because any of them may be needed for the next token: use model['stored']."
assert abs(_mem - 16.0) < 1e-9, f"8 billion stored parameters at 16 bits are 16 GB. You returned {_mem!r}. Use weight_gb(model['stored'], bits)."
assert abs(_share - 25) > 1e-9, "share is 25. Return a fraction, 0.25, not a percentage. The print line turns it into a percentage."
assert abs(_share - 4.0) > 1e-9, "share is 4.0. That is stored divided by active. Turn it over: active / stored."
assert abs(_share - 0.25) < 1e-9, f"2 billion active out of 8 billion stored is 0.25. You returned {_share!r}. Use model['active'] / model['stored']."
</script>
<div data-hint>Memory: everything stored has to be loaded. <code>weight_gb(model["stored"], bits)</code>.</div>
<div data-hint>Share: <code>model["active"] / model["stored"]</code>.</div>
</py-cell>

The new model needs 114.0 GB against 54.0, about twice the memory. For each token it uses 5.3% of what it stores: 3 billion parameters against 27 billion, nine times less arithmetic. The launch post says about 3.8 billion, which gives seven times. A mixture of experts **pays in memory and saves on work per token.** Real speed also depends on hardware and serving software, so "7 to 9 times" is a direction, not a promise.

### Why the file is bigger than the name

The model card's own line explains the gap you found in Predict: "35B with 3B activated, plus 20B n-gram embedding and 2B MTP". Hugging Face's launch post describes the big extra part: a table of about 20.5 billion parameters in the second layer, from which "Each token reads just 16 rows". Sixteen lookups in a table of that size cost almost nothing to compute. The table costs storage.

So this one release shows the two counts coming apart twice. The experts: 35 billion stored, about 3 billion used per token. The table: 20 billion stored, about two thousand numbers read per token. **Storage is paid on everything. Compute is paid on what is used.**

Where the stored parts must live is a question for the software that runs the model. The notes of two GGUF builds say the table can stay out of the fastest memory. One says it "is lazy-loaded from disk" and "is not resident in RAM". The other documents a setting that "keeps the table in system RAM, so a larger table needs more RAM, not more VRAM". (VRAM is the memory on the GPU.) You cannot get that from the name. You get it from the notes of the exact build.

A dense model has no such gap. `Qwen3.8-27B` stores 27,781,427,952 parameters in 55.6 GB. The name says 27B, the sum says 54 GB, and the file agrees.

### Bits per weight, measured from a file

Step 1 went from bits to bytes. Go the other way: take a real file and work out what it spends on each parameter.

<py-cell id="d2-bits" title="Exercise · bits_per_weight">
<script type="text/x-python" data-part="starter">
def bits_per_weight(file_bytes, params):
    return ____

PARAMS = 56_823_261_843                       # stored parameters, from the Hugging Face API
print(f"BF16 build: {bits_per_weight(113_646_872_640, PARAMS):.2f} bits per weight")
print(f"FP8 build:  {bits_per_weight(60_173_121_247, PARAMS):.2f} bits per weight")
</script>
<script type="text/x-python" data-part="solution">
def bits_per_weight(file_bytes, params):
    return file_bytes * 8 / params

PARAMS = 56_823_261_843                       # stored parameters, from the Hugging Face API
print(f"BF16 build: {bits_per_weight(113_646_872_640, PARAMS):.2f} bits per weight")
print(f"FP8 build:  {bits_per_weight(60_173_121_247, PARAMS):.2f} bits per weight")
</script>
<script type="text/x-python" data-part="check">
_b = bits_per_weight(1_000, 500)
assert isinstance(_b, (int, float)), f"bits_per_weight should return a number. It returned {_b!r}."
assert abs(_b - 2.0) > 1e-9, "bits_per_weight(1000, 500) returned 2.0. That is bytes per weight. A byte is 8 bits: multiply by 8."
assert abs(_b - 0.25) > 1e-9, "bits_per_weight(1000, 500) returned 0.25. The 8 is on the wrong side: bits are bytes times 8, then divide by the number of parameters."
assert abs(_b - 16.0) < 1e-9, f"1,000 bytes are 8,000 bits. Shared between 500 parameters that is 16 bits each. You returned {_b!r}. Use file_bytes * 8 / params."
</script>
<div data-hint>Bits in the file: <code>file_bytes * 8</code>. Share them between the parameters.</div>
</py-cell>

The `BF16` build comes out at 16.00. The `FP8` build comes out at 8.47, not 8. Hugging Face's record for that build shows why: 53.5 billion parameters are stored in 8 bits and 3.3 billion are kept at 16. **A label names the main format, not every number in the file.**

What the common labels mean:

| Label | Bits per weight | Notes |
|---|---|---|
| `F32` | 32 | Single precision, the ordinary float of most programming languages |
| `BF16`, `F16` | 16 | The main download of this release is `BF16` |
| `FP8` | 8 | The vendor's own smaller build of this release |
| `Q8_0` | 8 | A GGUF type. Hugging Face's docs call it a legacy method |
| `Q6_K` | "6.5625 bits-per-weight" | A GGUF type |
| `Q4_K` | "4.5 bits-per-weight" | A GGUF type |
| `Q2_K` | "2.625 bits-per-weight" | A GGUF type |

The quoted figures are from Hugging Face's table of GGUF types. GGUF is the file format of llama.cpp, a popular program for running models on your own machine. In a GGUF label the digit is the rough number of bits. `Q4_K_M` is not in that table. In the ggml-org repository the `Q4_K` and `Q4_K_M` files of this model have the same sizes, so 4.5 is the working figure for both. That build's notes say its small tensors "are kept at Q8_0" and some at `BF16`, so its average is above 4.5.

Fewer bits means each weight is rounded more coarsely. One community build of this model measured it on the n-gram table: against the 16-bit original, the error was 0.0053 at `Q8_0`, 0.0377 at 5 bits and 0.0758 at 4 bits (a relative error, where 0 means identical). What that does to answers depends on the model and the task, and the label does not say. So "it runs in 4-bit" has its own question: **how much worse is it at 4 bits, on what test?** [Quantization](#/l/7-inference/quantization) has you measure that on your own model.

### Distillation, in one line

A model name with "distilled" in it claims that a small model (the student) was trained to copy the outputs of a bigger one (the teacher). It says nothing about how well the copying went. *Ask:* distilled from what, on which data, and scored against the teacher on what? [Distillation](#/l/5-training/distillation) trains a student.

### A benchmark that broke, and the one after it

A version change is one way a score stops meaning what it did. A benchmark can also wear out. Step 2 used SWE-bench Verified as the famous one. Count what its top score was worth.

SWE-bench Verified has 500 coding problems. In February 2026 OpenAI, which had published it, checked 138 that a strong model kept failing. It found flawed tests or descriptions in 59.4% of them. The best published score was 80.9%.

<predict-q id="d4-p" kind="choice">

Suppose no flawed problem can be passed by honest work. What is the highest score a perfect engineer could get?

- 100%
- <span data-correct>About 84%</span>
- 80.9%
- About 41%

<div slot="reveal">

About 84%. Run the cell for the sum.

</div>
</predict-q>

<py-cell id="d4-ceiling">
<script type="text/x-python" data-part="starter">
total, audited, flawed_share, top = 500, 138, 59.4, 80.9

flawed = round(audited * flawed_share / 100)       # flawed problems they found
ceiling = (total - flawed) / total * 100           # best honest score, in percent
print("flawed problems found:", flawed)
print(f"honest ceiling: {ceiling:.1f}%    top score: {top}%")
print("problems between them: about", round((ceiling - top) * total / 100))
</script>
</py-cell>

They found 82 flawed problems, so honest work stops at 83.6%. The top score was 80.9%: about 13 problems of headroom on a test of 500. Two more points would not show better code.

OpenAI found something worse too. Every leading model it tested could reproduce the original fix, or exact details of the task, for some problems. They had seen the test in training. A model that memorised an answer can pass a broken test that an honest engineer fails.

Its conclusion: "we have stopped reporting SWE-bench Verified scores, and we recommend that other model developers do so too." A benchmark has a shelf life, and counting questions showed this one was near its end. [Why benchmarks saturate and leak](#/l/11-evals/why-benchmarks-break) goes further.

The ceiling is a rough sum: the audit covered 138 hard problems, and OpenAI says "at least" 59.4%.

The numbers are from OpenAI's post of 23 February 2026. The history is worth knowing, because the same thing will happen to whichever benchmark is in next year's posts.

- **2023.** The original SWE-bench: real GitHub issues from 12 Python repositories. A model is given the issue and must write a patch that makes the project's tests pass.
- **2024.** Some problems could not be solved as written. OpenAI had engineers review 1,699 of them and published SWE-bench Verified, "a curated set of 500 problems".
- **February 2026.** Progress slowed, "from 74.9% to 80.9% in the last 6 months". OpenAI audited 138 problems that one of its models "did not consistently solve over 64 independent runs". Result: "59.4% of the 138 problems contained material issues in test design and/or problem description". Of the audited problems, 35.5% had tests that enforced one particular implementation, and 18.8% had tests for behaviour the task never asked for.
- **The same post, on leakage.** "all frontier models we tested were able to reproduce the original, human-written bug fix used as the ground-truth reference, known as the gold patch, or verbatim problem statement specifics for certain tasks". The test questions were public code, and models are trained on public code. A model that has seen a test in training is said to be [[contaminated|contamination]].
- **The recommendation.** Stop reporting Verified. Use a newer benchmark, SWE-bench Pro, for now.
- **July 2026.** OpenAI audited SWE-Bench Pro too. Its pipeline "flagged 200 (27.4%) broken tasks, while the human annotation campaign identified 249 (34.1%)". It wrote: "we retract our earlier recommendation to adopt SWE-Bench Pro."

Three things to take from it:

1. A benchmark is software with bugs. Both audits found a large share broken: 59.4% of the hard problems checked in one, about 30% of all tasks in the other.
2. A public test leaks into training data. The longer it has been public, the less a high score means.
3. The count warned you first. When the top score is 13 problems below the honest ceiling, the next two points cannot mean much.

It is like a test suite that has gone stale: flaky tests, tests that check the implementation and not the behaviour, and a team that has learned to make them pass. The comparison stops here: your test suite is yours to fix. A public benchmark is fixed by its owner, slowly, while everyone keeps quoting it.

### A cheap token is not a cheap result

The hosted Qwen model is 67 times cheaper per input token than Opus 5.6. Whether it is cheaper for you depends on how often each one finishes your task, and on what a failure costs. [Tokens and cost](#/l/0-start/tokens-and-cost) introduced cost per successful task. Add one thing: a failed attempt may cost someone's time to notice and clean up.

The prices below are real. The workload, the success rates and the clean-up cost are **invented for the exercise**. You measure real ones on your own tasks.

<py-cell id="d3-solved" title="Exercise · cost per solved task, with the cost of failing">
<script type="text/x-python" data-part="starter">
def attempt_cost(price_in, price_out, tokens_in, tokens_out):
    return (tokens_in * price_in + tokens_out * price_out) / 1_000_000

def cost_per_solved(attempt, success_rate, failure_cost=0.0):
    """Average spend for one solved task. Each failed attempt also costs failure_cost to clean up."""
    return ____

small = attempt_cost(0.06, 0.36, 200_000, 20_000)      # Qwen Cloud prices
large = attempt_cost(4.00, 20.00, 200_000, 20_000)     # Claude Opus 5.6 prices
print(f"per attempt:              small ${small:.4f}   large ${large:.2f}")
for failure_cost in (0, 5):
    a = cost_per_solved(small, 0.30, failure_cost)     # invented: the small model solves 30%
    b = cost_per_solved(large, 0.90, failure_cost)     # invented: the large model solves 90%
    print(f"per solved, failure ${failure_cost}:   small ${a:6.2f}   large ${b:.2f}")
</script>
<script type="text/x-python" data-part="solution">
def attempt_cost(price_in, price_out, tokens_in, tokens_out):
    return (tokens_in * price_in + tokens_out * price_out) / 1_000_000

def cost_per_solved(attempt, success_rate, failure_cost=0.0):
    """Average spend for one solved task. Each failed attempt also costs failure_cost to clean up."""
    return (attempt + (1 - success_rate) * failure_cost) / success_rate

small = attempt_cost(0.06, 0.36, 200_000, 20_000)      # Qwen Cloud prices
large = attempt_cost(4.00, 20.00, 200_000, 20_000)     # Claude Opus 5.6 prices
print(f"per attempt:              small ${small:.4f}   large ${large:.2f}")
for failure_cost in (0, 5):
    a = cost_per_solved(small, 0.30, failure_cost)     # invented: the small model solves 30%
    b = cost_per_solved(large, 0.90, failure_cost)     # invented: the large model solves 90%
    print(f"per solved, failure ${failure_cost}:   small ${a:6.2f}   large ${b:.2f}")
</script>
<script type="text/x-python" data-part="check">
_c = cost_per_solved(1.0, 0.5)
assert isinstance(_c, (int, float)), f"cost_per_solved should return a number of dollars. It returned {_c!r}."
assert abs(_c - 0.5) > 1e-9, "cost_per_solved(1.0, 0.5) returned 0.5. You multiplied by the success rate. Half the attempts fail, so one success takes two attempts: divide."
assert abs(_c - 2.0) < 1e-9, f"At $1 an attempt and a 50% success rate, one solved task costs $2. You returned {_c!r}."
_f = cost_per_solved(1.0, 0.5, 4.0)
assert abs(_f - 2.0) > 1e-9, "The failure cost was ignored. An attempt fails with probability 1 - success_rate, and each failure costs failure_cost."
assert abs(_f - 10.0) > 1e-9, "cost_per_solved(1.0, 0.5, 4.0) returned 10. You charged the failure cost on every attempt. Only the failed share pays it: (1 - success_rate) * failure_cost."
assert abs(cost_per_solved(1.0, 0.25, 4.0) - 8.0) > 1e-9, "cost_per_solved(1.0, 0.25, 4.0) returned 8. You added the failure cost once, after dividing. Every failed attempt pays it, and one success takes several attempts: add it to the attempt first, then divide."
assert abs(_f - 6.0) < 1e-9, f"An attempt costs $1 plus, half the time, $4 of clean-up: $3 on average. One success takes two attempts, so $6. You returned {_f!r}. Use (attempt + (1 - success_rate) * failure_cost) / success_rate."
</script>
<div data-hint>The average cost of one attempt is <code>attempt + (1 - success_rate) * failure_cost</code>.</div>
<div data-hint>One success takes <code>1 / success_rate</code> attempts on average, so divide by <code>success_rate</code>.</div>
</py-cell>

With free failures the small model wins easily: $0.06 against $1.33 for a solved task. With a $5 clean-up after each failure it loses badly: $11.73 against $1.89. Nothing about the models changed between the two lines. Only your cost of a wrong answer did. That is the sixth question, "so what for me", and no release post can answer it.

Both posts say something like it. The Qwen card warns that a lower effort setting "may produce faster per-turn responses" but "can also lead to insufficient analysis, more failures, and repeated retries, which may increase total latency and token consumption". Anthropic's post plots scores against "cost per task", not against price per token.

### Replying to a forwarded post

Your CTO forwards a post: "new open model beats Opus at a tenth of the price". A reply that is useful in four lines:

1. **What it claims, in units.** "It reports X% on benchmark B, against Y% for Opus version V, and a hosted price of $a in and $b out."
2. **What is missing.** "It does not say how many tasks, at which effort setting, in which harness, or who ran it. 'Opus' has several versions at different prices."
3. **What I checked.** "The weights are N GB at 4 bits, so it needs a machine with more than N GB. The licence is L." For an open model you can always do this part.
4. **What I propose.** "Run both on twenty of our own tasks in our harness, and compare cost per solved task. Two days."

Never reply "it's hype" or "let's switch". Both are claims without numbers, like the post.

### Common mistakes when reading a release

| Mistake | What is actually true | How to check |
|---|---|---|
| "35B, so 70 GB" | The name may leave parts out | Add up the file list |
| Sizing memory from the active count | Everything stored must be available. Active parameters set the work per token | Use the total |
| "4-bit, so it fits" | It depends on the count | `params × bits ÷ 8`, then compare |
| GB against GiB | Download pages use 10⁹ bytes. Some tools report GiB, 2³⁰ bytes, about 7% larger | 113.6 GB is 105.8 GiB |
| "1M context, so I can send 1M tokens" | The window is shared with the output, and a host may allow less | Read "max input" on the host's page |
| "2 points better" | Points on a test of unknown size | Ask for the number of tasks |
| Reading every score as a share of tasks passed | Some tests give partial credit, as AutomationBench-AA v1.5 does. Some charts use ratings: the card's "AA-Briefcase v1.1 (Elo)" shows 1486 | Read how the benchmark marks, and the axis label. [Arenas and Elo](#/l/11-evals/arenas-and-elo) explains ratings |
| Checking a score against another page without the version | One name can cover two tests. On AutomationBench-AA the ranking of two models flipped between the card and the tester's pages | Ask for the version on both sides |
| Subtracting scores from two posts | Different harness, setting and tester | Look for one source that ran both |
| "B" read as bytes | In model names B is billion parameters | Parameters × bytes each gives bytes |
| Trusting an uploader's name | Anyone can upload a file called "…-distilled" | Read who published it and what they measured |

### In production

- **Keep a one-line record for each model you use:** id, parameters if known, precision, context, price in and out, licence, date checked. When a new release arrives you compare lines, not adjectives.
- **Self-hosting an open model moves the cost,** it does not remove it. You stop paying per token and start paying for memory, GPUs and the people who run them. The file size is the first input to that budget.
- **A quantized build is a different model for testing purposes.** If you tested the 16-bit build, you have not tested the 4-bit one.
- **Licences are read by a person,** and for anything that ships, by a lawyer. "Open" in a headline is not a licence.
- **Date everything.** Every number in the box above will be stale in weeks. Your record should say when it was read.

### Harder exercises

1. A release is named `NewModel-120B-A6B` and offers `F32`, `BF16`, `FP8` and `Q4_K` builds. Your server has two GPUs with 48 GB each. Which builds fit in the two together, by the name alone? What would you check in the file list before promising anything?
2. A post says a model scores 91.7% on a test of 198 questions. Work out how many questions that is. It is not a whole number. Give two explanations that do not involve a typing mistake, and the question you would ask to find out which is right.
3. Extend `missing` so that a claim comparing two scores also needs the fields `same_harness` and `same_setting`. Run it on the pair of Terminal-Bench numbers from the Right now box.
4. In the cost exercise, find the clean-up cost at which the small and the large model cost the same per solved task. Then change the small model's success rate to 60% and find it again. Which input matters more?
5. Take any release post published this month. Fill in the one-line record from "In production". Count the blanks. Then find one blank you can fill from a file list or a price page, and fill it.

### Interview questions

**A model is called "70B-A5B". What do the two numbers tell you?**
It is a mixture of experts model with 70 billion parameters in total, of which about 5 billion are used for any one token. The total predicts memory: all of it has to be available. The active count predicts the work per token, so speed and serving cost. Neither says anything about quality.

**How do you estimate the memory a model's weights need?**
Parameters times bits per weight, divided by 8, gives bytes. 70 billion at 16 bits is 140 GB, at 8 bits 70 GB, at about 4.5 bits about 39 GB. Then check the real file list, because names can leave parts out, and add memory for the context.

**A vendor says its model is two points better on a benchmark. What do you ask?**
How many tasks the benchmark has and whether each is pass or fail, so I can turn two points into a count. Which version. At which effort setting and in which harness. Who ran it. Whether the model I use today was run the same way. And whether the benchmark is still considered sound.

**Why did OpenAI stop reporting SWE-bench Verified?**
Two reasons in its February 2026 post. An audit of 138 hard problems found 59.4% had flawed tests or descriptions, so correct solutions were rejected. And every leading model tested could reproduce the reference fix or task details for some problems, which means the test had leaked into training data. Scores had stopped measuring coding ability.

**What does a quantization label such as Q4_K_M tell you, and what does it not?**
It says the weights are stored in about 4.5 bits each, in the GGUF format, so the file is a bit over a quarter of the 16-bit size. It does not say how much quality was lost, and it does not say that every part of the file is at that precision.

**"It's open source." What do you check?**
Whether the weights can be downloaded, which licence they are under and whether it allows commercial use, and whether training code or data are published. They are separate questions, and a model can answer yes to one and no to the others.

**Where does "reading a release like reviewing a pull request" stop working?**
In a review I can check out the branch and run the tests. With a closed model there is nothing to check out, and with a public benchmark I usually cannot rerun the vendor's harness. So most of the work is asking, and then running my own small test.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="20 GB">

A model has 40 billion stored parameters. How big are its weights at 16 bits, and at 4 bits?

<div slot="answer">

80 GB and 20 GB. Parameters × bits ÷ 8 gives bytes: 40 billion × 2 bytes = 80 GB, and 40 billion × half a byte = 20 GB.

</div>
</recall-q>
<recall-q id="r2">

A model is named "35B-A3B". Which number predicts the memory you need, which predicts the work per token, and what does neither tell you?

<div slot="answer">

The total (35B, or whatever the file really stores) predicts memory, because everything must be loaded. The active count (3B) predicts work per token, so speed and running cost. Neither tells you how good the answers are.

</div>
</recall-q>
<recall-q id="r3">

A post says a model is "2 points better" on a benchmark. Name the six questions, and say what the first one turns the claim into.

<div slot="answer">

Of what, measured how, by whom, against what, at what price, so what for me. "Of what" includes which version of the test, how many tasks and how they are marked: on 500 pass-or-fail tasks, 2 points is 10 tasks. Without the size it is not a count of anything.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="qwen4-35b-a3b-model-card,hf-welcome-qwen4,openai-swe-bench-verified-retired,openai-swe-bench-pro-audit,hf-gguf-quantization-types,anthropic-opus-5-6-announcement"></res-list>
