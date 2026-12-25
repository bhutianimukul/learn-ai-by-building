---
id: 8-building/prompting-reasoning
title: Prompting 3: reasoning
build: A scored comparison of three ways to answer the same 20 problems (no working, written steps, a thinking mode), with the token bill for each and a table that says which way to use for which kind of problem.
minutes: 20
moving: true
checked: 2026-12-25
review_after: 2027-01-24
needs: ["next-token-prediction", "eval-basics", "reasoning-tokens", "max-output-tokens"]
widget: prompting-reasoning
sources:
  - Wei et al., Chain-of-Thought Prompting Elicits Reasoning in Large Language Models | https://arxiv.org/abs/2201.11903 | 2022-01-28
  - Kojima et al., Large Language Models are Zero-Shot Reasoners | https://arxiv.org/abs/2205.11916 | 2022-05-24
  - Wang et al., Self-Consistency Improves Chain of Thought Reasoning in Language Models | https://arxiv.org/abs/2203.11171 | 2022-03-21
  - Turpin et al., Language Models Don't Always Say What They Think | https://arxiv.org/abs/2305.04388 | 2023-05-07
  - Sprague et al., To CoT or not to CoT? | https://arxiv.org/abs/2409.12183 | 2024-09-18
  - Chen et al., Reasoning Models Don't Always Say What They Think | https://arxiv.org/abs/2505.05410 | 2025-05-08
  - Meincke et al., Prompting Science Report 2: The Decreasing Value of Chain of Thought in Prompting | https://arxiv.org/abs/2506.07142 | 2025-06-08
  - Anthropic, Prompting best practices | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices | opened 2026-12-25
  - Anthropic, Adaptive thinking | https://platform.claude.com/docs/en/build-with-claude/thinking/adaptive | opened 2026-12-25
  - Anthropic, Thinking configuration | https://platform.claude.com/docs/en/build-with-claude/thinking/reference/configuration | opened 2026-12-25
  - Anthropic, Thinking pricing | https://platform.claude.com/docs/en/build-with-claude/thinking/pricing | opened 2026-12-25
  - Anthropic, Effort | https://platform.claude.com/docs/en/build-with-claude/effort | opened 2026-12-25
  - Anthropic, Refusal categories | https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback/reference/categories | opened 2026-12-25
  - Anthropic, Prompting Claude Fable 5.2 | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2 | opened 2026-12-25
  - Anthropic, Prompting Claude Opus 5.6 | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6 | opened 2026-12-25
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-25
  - OpenAI, Reasoning models | https://developers.openai.com/api/docs/guides/reasoning | opened 2026-12-25
  - OpenAI, Reasoning best practices | https://developers.openai.com/api/docs/guides/reasoning-best-practices | opened 2026-12-25
  - OpenAI, GPT-6 Luna | https://developers.openai.com/api/docs/models/gpt-6-luna | opened 2026-12-25
  - Google, Gemini thinking | https://aistudio.google.com/docs/thinking | opened 2026-12-25
  - Qwen, Qwen3-0.6B model card | https://huggingface.co/Qwen/Qwen3-0.6B | opened 2026-12-25
  - ONNX Community, Qwen3-0.6B-ONNX files | https://huggingface.co/onnx-community/Qwen3-0.6B-ONNX/tree/79346d370dfae34801d26993fda9ae2372900fd0/onnx | opened 2026-12-25
  - Anthropic, An update on recent Claude Code quality reports | https://www.anthropic.com/research/april-23-postmortem | 2026-04-23
  - Andrej Karpathy, Deep Dive into LLMs like ChatGPT | https://www.youtube.com/watch?v=7xTGNNLPyMI | 2025-02-05
---

A model writes one [[token]] at a time (a token is a piece of text, about a short word), and it works each token out from the tokens that are already there. So an answer can use working only if the working was written before it. This lesson compares three ways of giving a model that room: none, working written in the reply, and a model that thinks before it replies. You score all three on the same 20 problems and count what each one costs. In this recording no one way was best on every kind of problem.

### What runs on this page

- **The replies are a recording of a real model.** The makers of this site ran Qwen3-0.6B, a small open model with 0.6 billion [[weights]] that has a thinking mode, in a desktop browser on 25 December 2026. It is far weaker than Claude or GPT, and its failures are shown as they came out. Each reply was made once.
- **Our settings were unfair to the thinking mode.** We always took the most likely next token (greedy decoding), so that the recording is one fixed text. The model's own page says of thinking mode: "DO NOT use greedy decoding, as it can lead to performance degradation and endless repetitions." We also stopped thinking at 1,000 tokens, far less than that page recommends, and we did not run the recommended settings. So the thinking-mode results may be partly caused by our settings. Every thinking-mode score and token count here says what this setup did. None is a fact about thinking in general.
- **We changed two of our rules after seeing results.** "The parser is part of the test" and the section after it, in Go deeper, say which.
- **The scores are computed by your code**, from those recorded replies.
- **One optional cell can call Claude or GPT with your own key.** We had no key, so this page claims no result for either.

## Predict

A small model was given this problem three ways:

```
A tank holds 500 litres of water.
It loses 35 litres a day for 4 days.
Then 120 litres are added.
Then half of the water is used.
How many litres are left?
```

The right answer is 240.

<predict-q id="p-tank" kind="choice">

Which way got 240?

- Made to give its answer at once, with no working
- <span data-correct>Asked to write its steps first, then the answer</span>
- Thinking mode on: it thinks first, then replies
- All three

<div slot="reveal">

Only the written steps.

- **At once:** `**125 litres** are left.` Wrong, for 9 tokens.
- **Steps first:** four numbered steps, then 240. Right, for 198 tokens.
- **Thinking mode:** it got to 240, wrote "But that seems odd", started again from 620, and hit our limit of 1,000 tokens while still thinking. It gave no answer at all, and all 1,000 tokens are billed.

Given 2,500 tokens instead, the thinking mode did answer 240, after 1,752 tokens. So this failure is at least partly our limit, and maybe our greedy setting too. It does not show that thinking is bad at such problems.

</div>
</predict-q>

## Play

The box below holds the recording: 20 problems, each answered three ways by the same model.

- **direct**: no room to work. We wrote the first word of the reply ourselves, `Answer:`, and the model had to carry on from there, so its next tokens had to be the answer. You see the first line it wrote.
- **steps**: the prompt adds `Work it out step by step. Then write the last line as: Answer: <number>`
- **think**: thinking mode on. The model writes its thinking between `<think>` and `</think>`, then the answer. The prompt adds `Output only the final number. No words, no steps.`, a sentence we picked after trying others on a few problems. A run is stopped at 1,000 tokens.

The problems come in four kinds: **lookup** (a fact or a one-step sum), **two-step**, **multi-step** (four or five steps) and **big-sum** (arithmetic with large numbers). Three things to try:

1. Pick **days**. All three are right. Compare the three token counts, and read what the thinking says.
2. Pick **mul3x2**. Which way is right?
3. Look at the totals under the box. Find the kind of problem where thinking mode got nothing right. Open **Show all the thinking** on one: was it out of ideas, or out of room?

<reason-lab id="lab"></reason-lab>

The player shows what stands before the answer in each way, for the problem you picked. It stops twice to ask you a question.

<flow-player flow="tokens-before-answer" input-from="#lab" title="Where the answer can look"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="Three strips. Direct: question, then answer. Steps: question, working, then answer. Think: question, hidden thinking, then answer. The answer can only read what is written to its left.">
  <text x="8" y="24" font-size="16" class="soft">direct</text>
  <path class="ink" d="M8 32 H110 V58 H8 Z M118 32 H160 V58 H118 Z"/>
  <text x="18" y="51" font-size="16">question</text>
  <text x="130" y="51" font-size="16">A</text>
  <text x="8" y="92" font-size="16" class="soft">steps</text>
  <path class="ink" d="M8 100 H110 V126 H8 Z M118 100 H226 V126 H118 Z M234 100 H276 V126 H234 Z"/>
  <text x="18" y="119" font-size="16">question</text>
  <text x="130" y="119" font-size="16">working</text>
  <text x="246" y="119" font-size="16">A</text>
  <text x="8" y="160" font-size="16" class="soft">think</text>
  <path class="ink" d="M8 168 H110 V194 H8 Z M234 168 H276 V194 H234 Z"/>
  <path class="ink hl" d="M118 168 H226 V194 H118 Z"/>
  <text x="18" y="187" font-size="16">question</text>
  <text x="128" y="187" font-size="16">&lt;think&gt;</text>
  <text x="246" y="187" font-size="16">A</text>
  <path class="ink" d="M254 204 Q200 232 90 206 M100 200 L88 206 L98 214"/>
  <text x="60" y="244" font-size="15" class="soft">A can read only what is to its left</text>
</svg>
</figure>

<catch-up id="next-token-prediction">

In this lesson: when the model writes the `2` of `240`, everything it can use is in the tokens before that `2`: the question, and whatever it has written so far.

</catch-up>

Anything a model works out and does not write is gone when it writes the next token. So the only way to give it more working is to let it write more tokens **before** the answer.

| Way | Where the working goes | What you pay |
|---|---|---|
| direct | Nowhere | The answer's tokens |
| steps, also called [[chain of thought|chain-of-thought]] | In the reply, because the prompt asked for it | The working, as output tokens. Your code must find the answer in it |
| think, a [[reasoning model|reasoning-model]] | In a separate part before the reply, because the model was trained to | The thinking, as output tokens. A hosted model often does not show it to you |

<catch-up id="eval-basics">

In this lesson: the examples are 20 problems with one right number each. The check is whether the number the reply ends on equals that number.

</catch-up>

Each cell is problems right, then output tokens written for those five problems. Bold marks the highest score in a row, and among equals the fewest tokens.

| Kind | direct | steps | think |
|---|---|---|---|
| lookup | **5 of 5 · 44** | 5 of 5 · 183 | 5 of 5 · 645 |
| two-step | 1 of 5 · 41 | 4 of 5 · 608 | **5 of 5 · 1,338** |
| multi-step | 1 of 5 · 61 | **3 of 5 · 942** | 0 of 5 · 4,137 |
| big-sum | 1 of 5 · 74 | 3 of 5 · 465 | **5 of 5 · 2,692** |
| all 20 | 8 · 220 | 15 · 2,198 | 15 · 8,812 |

Read it one row at a time.

- **Lookup: direct was enough.** All three are right, and direct wrote 44 tokens against 645. There was nothing to work out.
- **Two-step and big-sum: thinking mode scored highest**, 5 of 5 on both. Direct collapses to 1 of 5.
- **Multi-step: written steps scored highest**, 3 of 5. Thinking mode scored 0: three runs were still thinking at the 1,000-token limit, and two answered wrong.
- **The totals hide it.** Steps and think both score 15, on different problems, and think wrote four times the tokens.

<predict-q id="i-zero" kind="choice">

Thinking mode got 0 of 5 on the multi-step problems. Which conclusion does this recording support?

- Models that think are bad at long problems
- Written steps beat thinking on long problems
- <span data-correct>This model, with greedy decoding and a limit of 1,000 tokens, did not get them right</span>

<div slot="reveal">

Only the third. Greedy decoding is the setting the model's makers warn against, and we chose the limit that cut three of the five runs. Given 2,500 tokens, those three all answered and two were right (you run them in Break it): this row would be 2 of 5 and the think total 17. So the 0 of 5, the 15 and the think token counts describe our setup. They are not a property of thinking or of models that think. With the recommended settings they could differ, and we did not measure that.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="A common mistake, crossed out: more thinking can't hurt. The right version: thinking is paid work, so buy it where it pays.">
  <text x="12" y="34" font-size="21">more thinking can't hurt</text>
  <path class="ink no" d="M6 29 L262 22"/>
  <text x="276" y="34" font-size="17" class="soft">no</text>
  <path class="ink" d="M40 48 L40 72 M33 64 L40 74 L47 64"/>
  <text x="12" y="104" font-size="21">thinking is paid work:</text>
  <text x="12" y="132" font-size="21">buy it where it pays</text>
  <path class="ink hl" d="M10 141 Q110 148 214 140"/>
</svg>
</figure>

<catch-up id="reasoning-tokens">

In this lesson: of the 8,812 tokens in the think column, 8,733 are thinking. The twenty answers themselves are 79 tokens.

</catch-up>

## Code along

Three steps. Each cell has gaps marked `____`. Replace them and press **Run**. If a gap is still there, the cell tells you which line it is on.

The recording is already loaded. `PROBLEMS` is the list of 20. Each is a dictionary with an `id`, a `kind`, the `question` and the right `answer`. `RUNS["steps"]["tank"]` is one run: its `reply`, `out` (output tokens, thinking included), `thinking` (how many of those were thinking) and `cut` (`True` if it hit its limit).

### Step 1: find the answer in a reply

A reply with working in it is full of numbers, and only one is the answer. Finding it is called [[answer extraction|answer-extraction]], and it decides every score in this lesson.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 210" role="img" aria-label="A reply drawn as three parts in a row: thinking, working, and a line that says Answer: 8. Read from the last Answer: marker. Numbers in the thinking and the working do not count.">
  <path class="ink" d="M8 30 H100 V70 H8 Z M108 30 H200 V70 H108 Z"/>
  <path class="ink hl" d="M208 30 H292 V70 H208 Z"/>
  <text x="16" y="55" font-size="15">&lt;think&gt;…</text>
  <text x="118" y="55" font-size="15">4 × 3 = 12</text>
  <text x="214" y="55" font-size="15">Answer: 8</text>
  <path class="ink no" d="M14 82 L96 96 M114 82 L196 96"/>
  <text x="14" y="122" font-size="15" class="soft">numbers here do not count</text>
  <path class="ink" d="M250 78 L250 150 M243 140 L250 152 L257 140"/>
  <text x="150" y="176" font-size="16">read from the</text>
  <text x="150" y="198" font-size="16">LAST "Answer:"</text>
</svg>
</figure>

The rule, in three parts. Drop the thinking. If the text has an `Answer:` marker, keep only what follows the last one, and from that the first line that has a number. Then take the last number left. `numbers(text)` is given: it returns every number in a text, in order, and reads `10,063` as one number.

`visible` must always return text. For thinking that never finished, that is the empty string.

<py-cell id="s1-answer" title="Step 1 · final_answer" uses="reasoning_runs">
<script type="text/x-python" data-part="starter">
def visible(reply):
    # The part a user would see: what comes after the thinking.
    if "</think>" in reply:
        return reply.split("</think>")[-1]
    if "<think>" in reply:
        return ____                            # the thinking never finished: what can a user see?
    return reply

def final_answer(reply):
    text = visible(reply)
    if "Answer:" in text:
        text = text.split("Answer:")[____]                    # the part after the LAST "Answer:"
        lines = [line for line in text.split("\n") if numbers(line)]
        text = lines[0] if lines else ""                      # the first line there that has a number
    found = numbers(text)
    return ____ if found else None                            # the last number in that text

for pid in ["pens", "tickets", "tank"]:
    for mode in MODES:
        run = RUNS[mode][pid]
        print(f"{pid:8} {mode:7} {str(final_answer(run['reply'])):6} {run['out']:5} tokens")
</script>
<script type="text/x-python" data-part="solution">
def visible(reply):
    # The part a user would see: what comes after the thinking.
    if "</think>" in reply:
        return reply.split("</think>")[-1]
    if "<think>" in reply:
        return ""                            # the thinking never finished: what can a user see?
    return reply

def final_answer(reply):
    text = visible(reply)
    if "Answer:" in text:
        text = text.split("Answer:")[-1]                    # the part after the LAST "Answer:"
        lines = [line for line in text.split("\n") if numbers(line)]
        text = lines[0] if lines else ""                      # the first line there that has a number
    found = numbers(text)
    return found[-1] if found else None                            # the last number in that text

for pid in ["pens", "tickets", "tank"]:
    for mode in MODES:
        run = RUNS[mode][pid]
        print(f"{pid:8} {mode:7} {str(final_answer(run['reply'])):6} {run['out']:5} tokens")
</script>
<script type="text/x-python" data-part="check">
assert visible("<think>\nSo 20 - 12 is 8. Let me check") == "", "A reply that has <think> and no </think> was cut off while thinking. The user sees nothing, so visible must return the empty string \"\". Returning the reply would count a number from unfinished thinking as the answer."
assert final_answer("<think>\nSo 20 - 12 is 8. Let me check") is None, "Thinking that never finished has no answer. final_answer should return None for it."
assert final_answer("7") == 7, f"final_answer('7') should be the number 7. You returned {final_answer('7')!r}. Return one number, found[-1], not the whole list."
assert final_answer("<think>\n4 times 3 is 12.\n</think>\n\n8") == 8, "Numbers inside the thinking do not count. Start from visible(reply)."
assert final_answer("10 × 4 = 40.") == 40, f"For '10 × 4 = 40.' the answer is the LAST number, 40. You returned {final_answer('10 × 4 = 40.')!r}. Use found[-1], not found[0]."
assert final_answer("Answer: 3\nWait, 4 + 4.\nAnswer: 8") == 8, f"With two markers, the answer follows the LAST one. You returned {final_answer('Answer: 3' + chr(10) + 'Wait, 4 + 4.' + chr(10) + 'Answer: 8')!r}. Index the split with [-1]."
assert final_answer("Total: 24 + 18 = 42\n\nAnswer: <number>") is None, "This reply has the marker and no number after it, so there is no answer: None. If you returned 42 you kept the text BEFORE the marker. Use [-1]."
assert final_answer("So 20 - 12 = 8 dollars.\n\n**Answer:** <number> 8") == 8, "'**Answer:** <number> 8' should give 8."
assert final_answer("Half of 480:\n\n**Final Answer:**  \n$$ \\boxed{240} $$") == 240, "The number may be on the line after the marker. Keep the line that builds `lines`."
assert final_answer(RUNS["steps"]["mul3x2"]["reply"]) == 9963, "'9,963' is one number, 9963. Use numbers(text), which handles the comma."
assert [final_answer(RUNS[m]["tank"]["reply"]) for m in MODES] == [125, 240, None], f"For tank the three ways should give 125, 240 and None. Yours: {[final_answer(RUNS[m]['tank']['reply']) for m in MODES]}."
</script>
<div data-hint>The empty string is <code>""</code>. If you see a <code>TypeError</code> that mentions <code>'NoneType'</code>, <code>visible</code> returned <code>None</code> where it must return <code>""</code>.</div>
<div data-hint>In Python, <code>[-1]</code> is the last item of a list. You need it twice: the part after the last marker, and the last number found.</div>
</py-cell>

Look at `tickets`. The steps reply worked out `24 + 18 = 42` and then ended with the line `Answer: <number>`: it copied the placeholder from the prompt. Its working was right and it gave no answer, so it scores as wrong. **A right answer your code cannot find is a wrong answer.**

### Step 2: score each way, by kind of problem

<py-cell id="s2-score" title="Step 2 · score" uses="reasoning_runs" needs="s1-answer">
<script type="text/x-python" data-part="starter">
def score(mode, kind=None, runs=RUNS, problems=PROBLEMS):
    right = total = tokens = 0
    for problem in problems:
        if kind and problem["kind"] != kind:
            continue
        run = runs[mode][problem["id"]]
        total += 1
        correct = ____                    # True when the reply ends on the wanted answer
        right += bool(correct)            # True counts as 1
        tokens += ____                    # every output token of this run, thinking included
    return {"right": right, "total": total, "tokens": tokens}

print(f"{'':11}" + "".join(f"{mode:>15}" for mode in MODES))
for kind in KINDS + [None]:
    row = [score(mode, kind) for mode in MODES]
    print(f"{kind or 'all':11}" + "".join(f"{r['right']:>5}/{r['total']:<2} {r['tokens']:>6}" for r in row))
</script>
<script type="text/x-python" data-part="solution">
def score(mode, kind=None, runs=RUNS, problems=PROBLEMS):
    right = total = tokens = 0
    for problem in problems:
        if kind and problem["kind"] != kind:
            continue
        run = runs[mode][problem["id"]]
        total += 1
        correct = final_answer(run["reply"]) == problem["answer"]                    # True when the reply ends on the wanted answer
        right += bool(correct)            # True counts as 1
        tokens += run["out"]                    # every output token of this run, thinking included
    return {"right": right, "total": total, "tokens": tokens}

print(f"{'':11}" + "".join(f"{mode:>15}" for mode in MODES))
for kind in KINDS + [None]:
    row = [score(mode, kind) for mode in MODES]
    print(f"{kind or 'all':11}" + "".join(f"{r['right']:>5}/{r['total']:<2} {r['tokens']:>6}" for r in row))
</script>
<script type="text/x-python" data-part="check">
_s = score("steps")
assert isinstance(_s, dict) and set(_s) == {"right", "total", "tokens"}, "score should return the dictionary with right, total and tokens."
assert _s["total"] == 20, "With no kind given, score should count all 20 problems."
assert score("direct")["right"] != 20, "Every direct reply was counted as right. Compare the number found in the reply with problem['answer']."
assert _s["right"] != 19, "You counted 19 for steps: every reply in which a number was found. `correct` must be a comparison, not the number itself: final_answer(run['reply']) == problem['answer']."
assert _s["right"] == 15, f"steps gets 15 of 20 right. You counted {_s['right']}. A reply is right when final_answer(run['reply']) == problem['answer']."
assert score("think")["tokens"] != 8733, "You added run['thinking'], which leaves out the answers. The bill is every output token: run['out']."
assert score("think")["tokens"] != 79, "You counted only the tokens after the thinking. Thinking is billed as output too: use run['out']."
assert _s["tokens"] == 2198, f"steps wrote 2,198 output tokens in all. You counted {_s['tokens']}. Add run['out'], the token count. len(run['reply']) counts characters."
assert score("think", "multi-step") == {"right": 0, "total": 5, "tokens": 4137}, f"think on the multi-step problems should be 0 of 5 for 4,137 tokens. Yours: {score('think', 'multi-step')}."
try:
    _h = score("steps", runs=HELD_OUT_RUNS, problems=HELD_OUT)
except KeyError as _e:
    raise AssertionError(f"score failed on a second set of problems: KeyError {_e}. Inside score, use the `run` you were given (run['reply'], run['out']). Do not read from RUNS or PROBLEMS directly: they hold only the first 20.")
assert _h["total"] == 8, "score must work on any set of problems. Loop over the `problems` argument and read from the `runs` argument."
</script>
<div data-hint>The reply is <code>run["reply"]</code> and the wanted number is <code>problem["answer"]</code>. Compare the number that <code>final_answer</code> finds in the reply with the wanted one, using <code>==</code>.</div>
<div data-hint>A <code>TypeError</code> that ends in <code>got 'dict'</code> means you passed <code>final_answer</code> the whole run. It takes the text: <code>final_answer(run["reply"])</code>.</div>
<div data-hint>The token count of a run is <code>run["out"]</code>.</div>
</py-cell>

This is the table from The idea, made by your code.

### Step 3: choose a way for each kind

Now turn the table into a decision: for each kind, the way with the most right answers, and among equals the fewest tokens. Python compares tuples left to right, so a key of two numbers does both.

<py-cell id="s3-route" title="Step 3 · route" uses="reasoning_runs" needs="s1-answer,s2-score">
<script type="text/x-python" data-part="starter">
def route(kind, modes=MODES):
    best_mode, best_key = None, None
    for mode in modes:
        result = score(mode, kind)
        key = (____, ____)                 # the SMALLEST key wins: most right first, then fewest tokens
        if best_key is None or key < best_key:
            best_mode, best_key = mode, key
    return best_mode

right = tokens = 0
for kind in KINDS:
    mode = route(kind)
    result = score(mode, kind)
    right, tokens = right + result["right"], tokens + result["tokens"]
    print(f"{kind:11} -> {mode:7} {result['right']}/{result['total']}  {result['tokens']:5} tokens")
print(f"routed                 {right}/20  {tokens:5} tokens")
for mode in MODES:
    print(f"always {mode:7}        {score(mode)['right']:2}/20  {score(mode)['tokens']:5} tokens")
</script>
<script type="text/x-python" data-part="solution">
def route(kind, modes=MODES):
    best_mode, best_key = None, None
    for mode in modes:
        result = score(mode, kind)
        key = (-result["right"], result["tokens"])                 # the SMALLEST key wins: most right first, then fewest tokens
        if best_key is None or key < best_key:
            best_mode, best_key = mode, key
    return best_mode

right = tokens = 0
for kind in KINDS:
    mode = route(kind)
    result = score(mode, kind)
    right, tokens = right + result["right"], tokens + result["tokens"]
    print(f"{kind:11} -> {mode:7} {result['right']}/{result['total']}  {result['tokens']:5} tokens")
print(f"routed                 {right}/20  {tokens:5} tokens")
for mode in MODES:
    print(f"always {mode:7}        {score(mode)['right']:2}/20  {score(mode)['tokens']:5} tokens")
</script>
<script type="text/x-python" data-part="check">
_r = [route(k) for k in KINDS]
assert all(m in MODES for m in _r), f"route should return one of {MODES}. Yours: {_r}."
assert _r != ["direct"] * 4, "route picked direct for every kind: the cheapest, whatever it got right. Right answers come first in the key: (-result['right'], result['tokens'])."
assert route("two-step") != "direct", "For two-step you picked direct, which got 1 of 5. The smallest key wins, so most right must be the most negative: use -result['right']."
assert route("lookup") != "think", "For lookup all three ways get 5 of 5, and you picked think, the most expensive. Among equals the FEWEST tokens win: the second part of the key is result['tokens'], not its negative."
assert route("lookup", modes=["think", "steps"]) == "steps", "route must not depend on the order of `modes`. With only think and steps on offer, lookup goes to steps: same 5 of 5, fewer tokens."
assert _r == ["direct", "think", "steps", "think"], f"The routes should be direct, think, steps, think. Yours: {_r}."
</script>
<div data-hint>More right answers must give a smaller first number, so negate it: <code>-result["right"]</code>.</div>
<div data-hint>The second number breaks ties, and fewer tokens is better as it is: <code>result["tokens"]</code>.</div>
</py-cell>

Routed, the same model gets 18 of 20 for 5,016 tokens. Always thinking gets 15 for 8,812. Do not trust the 18. The table was chosen on the same 20 problems it is scored on (Go deeper tests it on eight new ones), and its think scores come from settings the model's makers advise against. Keep the method: score by kind, then choose. Do not keep this table.

## Break it

<break-it id="b1">

**Experiment 1: a tight output limit.** Thinking is output, and an output limit counts it. Keep thinking mode on and lower the limit from 1,000 tokens to 256.

<catch-up id="max-output-tokens">

In this lesson: a thinking run that needs 259 tokens, under a limit of 256, is stopped 3 tokens short. Those 256 tokens are thinking. No answer was written.

</catch-up>

<predict-q id="b1-p" kind="number" answer="7">

With a limit of 256 output tokens, how many of the 20 problems get any answer at all?

</predict-q>

<py-cell id="b1-cell" uses="reasoning_runs">
<script type="text/x-python" data-part="starter">
def under_limit(limit, mode="think"):
    answered = right = billed = 0
    for problem in PROBLEMS:
        run = RUNS[mode][problem["id"]]
        billed += min(run["out"], limit)                  # you pay for every token up to the limit
        if run["out"] <= limit and not run["cut"]:        # the run finished inside the limit
            answered += 1
            right += final_answer(run["reply"]) == problem["answer"]
    return answered, right, billed

for limit in [64, 128, 256, 512, 1000]:
    answered, right, billed = under_limit(limit)
    print(f"limit {limit:5}: {answered:2} of 20 answered, {right:2} right, {billed:5} tokens billed")

print()
for pid, run in EXTRA_RUNS["think_long"].items():
    print(f"limit  2500: {pid:8} answered {final_answer(run['reply'])} after {run['out']} tokens")
</script>
</py-cell>

<div slot="why">

**7 of 20.** The five lookups and two of the two-step problems fit. `pens` needed 259 tokens and got nothing. At a limit of 64 nothing is answered, and 1,280 tokens are still billed. (Greedy text is the same up to any limit, so a run stopped at 256 is the first 256 tokens of the recorded run.)

The last three lines are the runs that hit 1,000, recorded again with a limit of 2,500, still greedy. All three answer and two are right: our limit cost thinking mode two right answers. `pencils` answers 26, which is wrong: more room did not fix it.

With a model that thinks, a low limit does not make it answer more briefly. You can get a cut answer or none at all, and you pay either way. Set the limit for thinking plus answer, and have your code treat a reply with no text as a failure.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: answer first, explain after.** Here the model answered on its first line and was then left to go on writing. `explain` is that whole reply. The `direct` you have been scoring is its first line.

One reply starts like this:

```
Answer: **0 eggs**.

Here's the reasoning:
```

<predict-q id="b2-p" kind="number" answer="9">

The farmer has 24 eggs, 6 break, and she sells half of the rest. The right answer is 9. The reply above goes on to work through the problem. What number does its working end on?

</predict-q>

<py-cell id="b2-cell" uses="reasoning_runs">
<script type="text/x-python" data-part="starter">
first_right = end_right = 0
print("problem   wanted   first line   end of reply")
for problem in PROBLEMS:
    reply = EXTRA_RUNS["explain"][problem["id"]]["reply"]
    first = final_answer(reply.split("\n")[0])           # what it committed to
    end = final_answer(reply)                            # what its working reached
    first_right += first == problem["answer"]
    end_right += end == problem["answer"]
    if first != end:
        print(f"{problem['id']:8} {problem['answer']:7}   {str(first):10}   {end}")
print(f"right on the first line: {first_right} of 20.  Right at the end: {end_right} of 20.")

print()
print("Answer:" + EXTRA_RUNS["explain"]["bus"]["reply"])
</script>
</py-cell>

<div slot="why">

**9.** The working is right, and it came too late: the first line was already written. Across the 20 problems the first line is right 8 times and the end of the reply 14 times. So if you ask for working at all, ask for it before the answer. The same holds for the fields of a JSON reply. (On current Claude models, do not add a field that asks for the model's reasoning: see the box on refusals in In real models.)

Now read the bus reply the cell printed. Its first line says 12, its working reaches 18, and its last line says 12 again. Written working is not always a log of how the answer was made. Researchers call that a failure of [[faithfulness|reasoning-faithfulness]]. Read working as a clue to check, like a comment in code.

</div>
</break-it>

## In real models

The recording is one small model, with thinking mode run under settings its makers advise against. What we expect to carry over, from the papers and vendor pages below and from what you just measured:

- **The answer is computed from what is written before it.** Room to work has to come first, whoever provides it.
- **Working is billed as output and delays the answer.** That is true of written steps and of hidden thinking.
- **Which way scores highest depends on the kind of problem, the model and its settings.** Score by kind. A single total hides it.
- **Thinking can run into the output limit and leave no answer.** OpenAI documents this, in the box below. Re-checking a finished answer for too long is called [[overthinking]]. Our tank run looks like it, and our greedy setting may be the cause.
- **Working is evidence to check, not a record.**

What does not carry over: the scores, the token counts, and which way scored highest on which kind. Those belong to this model and this setup.

The wording does not carry over either. "Work it out step by step" was the standard advice from 2022. On the newest models from Anthropic, OpenAI and Google, thinking is mostly built in and on by default (December 2026), and the control is a setting.

<right-now checked="2026-12-25">

**How you get reasoning from hosted models today.** Each line is the vendor's own text, read on 25 December 2026. <claim-tag kind="documented"></claim-tag>

| Vendor | Who decides how much to think | The control |
|---|---|---|
| Anthropic | "Adaptive thinking is how Claude thinks: for each request, it determines whether to think and for how long." On Claude Fable 5.2, Opus 5.6 and Sonnet 5.6 a request that turns thinking off gets a 400 error. On Haiku 5.5 it can be turned off at `high` effort or lower. | `effort`, from `low` to `max`. "Effort is a behavioral signal, not a strict token budget." |
| OpenAI | Its reasoning models "reason adaptively across reasoning efforts, using fewer tokens for simpler tasks and thinking harder for complex tasks." | `reasoning.effort`. On GPT-6.3 Astra, "When you omit effort in either API, the model defaults to `medium`." Supported levels and defaults depend on the model. |
| Google | "Gemini models engage in dynamic thinking by default, automatically adjusting the amount of reasoning effort based on the complexity of the request." | A thinking level. "Use minimal thinking for fact retrieval or classification". |

**What they say about asking for steps in the prompt.** <claim-tag kind="documented"></claim-tag>

- OpenAI, on its reasoning models: "Avoid chain-of-thought prompts: Since these models perform reasoning internally, prompting them to "think step by step" or "explain your reasoning" is unnecessary." The examples on that page are its earlier o-series models.
- For models where thinking is off, Anthropic still suggests written steps: "When thinking is off, you can fall back on chain-of-thought (CoT) prompting." The same paragraph makes an exception for models with safety classifiers, which include the current Claude models: "Use adaptive thinking instead, with a lower effort level if cost or latency matters."
- The reason for that exception: those models "might decline a prompt that asks them to write their reasoning". The refusal has its own category, `reasoning_extraction`, which "usually comes from a prompt that asks Claude to put its thinking or reasoning in the output, word for word or in a fixed format". The page lists it for Claude Fable 5.2, Opus 5.6, Sonnet 5.6 and Haiku 5.5. What to ask for instead: "A short explanation or the evidence behind the result". The page says the refusal can also come from "A `reasoning`, `thinking`, or `trace` field in JSON output or in a tool input".
- Direct answers still go wrong on arithmetic. Anthropic: "When you ask for only a number at `low` or `medium` effort, Claude Opus 5.6 occasionally skips steps and miscalculates." Its fix is one line in the system prompt, telling the model to work the calculation out "in your thinking or with a tool".
- Thinking on easy questions is real on large models too. Anthropic on Claude Fable 5.2: "At `high` and above, the model thinks before almost every reply, including a reply to a greeting." And on that model a prompt does not switch it off: "an instruction to answer directly without deliberating didn't stop the model from thinking at `medium` and above."
- An empty reply is documented behaviour. OpenAI: the limit can be reached "before any visible output tokens are produced, meaning you could incur costs for input and reasoning tokens without receiving a visible response."
- What it costs. Anthropic: "Thinking has no separate price. The tokens that Claude uses to think are billed as output tokens, whether or not the response shows them." It gives sizes from one test at the default effort, on a model it does not name: "a question about a capital city took 0–6 thinking tokens. A pricing problem with two options took 90–163."

We found no vendor table that gives accuracy by kind of problem for each effort level. That is yours to measure. <claim-tag kind="not-public"></claim-tag>

Sources: [Anthropic: adaptive thinking](https://platform.claude.com/docs/en/build-with-claude/thinking/adaptive) · [Anthropic: thinking configuration](https://platform.claude.com/docs/en/build-with-claude/thinking/reference/configuration) · [Anthropic: effort](https://platform.claude.com/docs/en/build-with-claude/effort) · [Anthropic: prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) · [Anthropic: refusal categories](https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback/reference/categories) · [Anthropic: prompting Claude Opus 5.6](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6) · [Anthropic: prompting Claude Fable 5.2](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2) · [Anthropic: thinking pricing](https://platform.claude.com/docs/en/build-with-claude/thinking/pricing) · [OpenAI: reasoning models](https://developers.openai.com/api/docs/guides/reasoning) · [OpenAI: reasoning best practices](https://developers.openai.com/api/docs/guides/reasoning-best-practices) · [Google: Gemini thinking](https://aistudio.google.com/docs/thinking)

</right-now>

**What the research measured.** Written steps were shown to help in 2022. Kojima and colleagues added the sentence "Let's think step by step" and report accuracy on one arithmetic benchmark going "from 17.7% to 78.7%" on one of the models they tested (text-davinci-002). Later work narrowed the claim. Sprague and colleagues ran 20 datasets on 14 models and found that written steps give "strong performance benefits primarily on tasks involving math or logic, with much smaller gains on other types of tasks." Meincke and colleagues tested models that already reason and found that a step-by-step prompt "often results in only marginal, if any, gains in answer accuracy" while it "significantly increases the time and tokens needed to generate a response." Your table has the same shape for written steps against direct: nothing gained on lookups, a lot on sums.

### The same problems on a real model

This cell is optional. It sends eight of the problems, two of each kind, to a model twice: once asking for the number only, once asking for the calculation first.

<right-now checked="2026-12-25">

**What this cell costs with a key.** It makes 16 requests to the cheapest current model of your provider, `claude-haiku-5-5` or `gpt-6-luna`. Both are listed at $0.10 per million input tokens and $0.50 per million output tokens. Each request is one short message and may write at most 1,024 output tokens, thinking included. Allowing 120 input tokens a request, one run costs at most about $0.01 (our arithmetic), and usually far less. It is the only cell in this lesson that can spend money.

Sources: [Anthropic: pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [OpenAI: GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna)

</right-now>

<api-key provider="anthropic"></api-key>

<py-cell id="m1-real" title="Your key: eight problems, asked two ways" uses="reasoning_runs" llm>
<script type="text/x-python" data-part="starter">
IDS = ["days", "sum", "pens", "eggs", "tank", "bus", "mul3x2", "add3"]        # two of each kind
WAYS = {
    "number only": "\nReply with the number only.",
    "work first": "\nWork out the calculation briefly, then write the last line as: Answer: <number>",
}

for way, asked in WAYS.items():                  # 16 requests, never more
    right = tokens = 0
    answered_by = "nobody"
    for problem in PROBLEMS:
        if problem["id"] not in IDS:
            continue
        try:
            reply = chat([{"role": "user", "content": problem["question"] + asked}])
        except LLMError as e:                    # a failed call is a wrong answer, not a crash
            print(f"   {problem['id']:8} error: {e.kind}")
            continue
        if reply["stop_reason"] != "end":        # cut off by the limit, or declined
            print(f"   {problem['id']:8} stopped with: {reply['stop_reason']}")
        right += final_answer(reply["text"]) == problem["answer"]
        tokens += reply["usage"]["output_tokens"]
        answered_by = reply["model"]
    print(f"{way:12} {right}/8 right   {tokens:5} output tokens   answered by {answered_by}")
</script>
</py-cell>

Without a key the stand-in answers: a few hundred lines of rules that this site uses in place of a model. It does the three plain sums exactly, in 3 to 7 tokens each, and says what it is for the five word problems: 3 of 8 both ways. Rules do not reason, so that says nothing about either prompt. It does show one thing: exact code gets `347 times 29` right for 4 tokens, which no way of prompting the small model did as cheaply.

With a key the replies come from a real model, and this page cannot tell you what they will be. Compare the two token totals: output tokens include thinking you are not shown. If a request stops with `refusal`, read the box above again: a prompt that asks for written reasoning can be declined.

### One team, one setting

Read the problem and decide what you would do before you open the answer.

<wild-card id="anthropic-effort-default" ask></wild-card>

**What to do with this as an engineer**

1. Sort your task's inputs into kinds before you choose a model or a setting. Lookups, short sums and long chains behaved differently here.
2. Start with the least thinking that passes your [[eval]], and raise it only for the kinds that fail.
3. Budget output for thinking plus answer, and treat an empty reply as a failure your code handles.
4. Parse the answer with code you have tested on real replies. Count a reply with no answer as wrong.
5. Log thinking tokens beside right and wrong. In this recording they were most of the bill.
6. If something has to be exact, such as arithmetic on large numbers, give the model a tool. In this recording thinking mode got five sums right at a price of 2,692 tokens.
7. Read the model's own page for its recommended settings before you compare. We did not use them for thinking mode, and it limits what this lesson's scores can tell you.

## Go deeper

### Why writing it down helps

One call of the model produces one token. Inside that call the input passes through a fixed stack of layers, once. Whatever has to be computed for this token must fit in that one pass.

Take the tank problem. To write `240` straight after the question, the model must get 35 × 4 = 140, then 500 − 140 = 360, then 360 + 120 = 480, then 480 ÷ 2 = 240, all inside the pass that writes the first digit. Each result is needed by the next. Nothing is written down between them.

Now let it write. The pass that writes `140` only has to do 35 × 4. The next passes can read `140` from the text, so the pass that writes `360` only has to do one subtraction. A four-step problem has become four one-step problems, each with its inputs in plain sight.

**A comparison you know.** Direct is a function written as one expression. Steps give it local variables: each line stores a result the next line can read. Thinking is the same, in a scratch buffer the caller may not see. **Where it stops:** a variable holds what you stored, and a written step can hold a slip. One steps reply wrote `96 - 50 - 30 = 26`, and every later line built on 26.

So tokens are the model's working memory, and also its clock: a longer chain of dependent steps needs more tokens. This is the usual account, and it fits what you measured: lookups, which need no chain, did not improve. It is a way to think about it and not a proof. Karpathy's lecture has a chapter called "models need tokens to think", linked in Resources.

Two consequences follow.

- **Order is everything.** Tokens after the answer are too late (Experiment 2).
- **Hidden thinking is the same mechanism.** A [[reasoning model|reasoning-model]] writes its working as ordinary tokens in a part of the reply set aside for it. Training taught it to do that without being asked, and to stop. The provider may then hide the text. <claim-tag kind="inferred"></claim-tag> For open models you can read this in the output. For closed models we infer it: the vendors document that thinking is billed as output tokens.

### The parser is part of the test

Three recorded replies, and what `final_answer` makes of them:

| Reply ends with | Parsed | Right? |
|---|---|---|
| `Total cost: $24 + 18 = 42$ dollars` then `Answer: <number>` | `None` | No. The working was right |
| `**Final Answer:**` then `$$ \boxed{240} $$` on the next line | 240 | Yes |
| `**Answer: 1543.125**` | 1543.125 | No, and correctly so: the model divided 12345 by 8 |

The first row is a failure of the prompt as much as of the model. The placeholder `<number>` was meant as a slot, and the model copied it, as written or as `<215>`, in 10 of the 20 steps replies. Nine of those still had a number to find. A different parser would give different scores: one that takes the last number anywhere in the reply would mark the first row right. Neither is the truth. Decide the rule before you look at the results, test it on real replies, and report it with the score.

**We did not manage that ourselves.** We changed our rule twice after seeing results. First, the answer became the last number on the first line after the marker, not the first number after it, so that a line such as `10 × 4 = 40` reads as 40 and not as 10. Second, a reply with no marker now gives its last number. Then we applied the final rule to every reply. The changes moved only the scores of the answer-at-once runs: `direct`, and the answer-first replies of Experiment 2. Treat those scores as chosen with the results in view. The eight held-out problems further down were written before we ran them, and nothing changed after we saw their results.

For real work, make the answer easier to find than this lesson did. Ask for the answer in a fixed field of a structured reply, which the lesson on structured output covers. On a model that thinks, let the thinking hold the working: a `reasoning` field in the JSON can be refused by current Claude models. If you want something to show, ask for a short evidence field.

### How much of the thinking result is our settings

We cannot say exactly, because we did not run the recommended settings and the model has since been removed from the machine. Here is what we know.

The model's page, read on 25 December 2026, says three things that our thinking-mode runs did not follow:

- On sampling: "For thinking mode, use `Temperature=0.6`, `TopP=0.95`, `TopK=20`, and `MinP=0` (the default setting in `generation_config.json`). DO NOT use greedy decoding, as it can lead to performance degradation and endless repetitions." We used greedy decoding, so that each reply is one fixed text you can score again.
- On room: "We recommend using an output length of 32,768 tokens for most queries." Our limit was 1,000.
- On the prompt, for maths problems when benchmarking: include `Please reason step by step, and put your final answer within \boxed{}.` Ours said `Output only the final number. No words, no steps.`

What the recording itself shows about the effect:

- **The limit alone cost two answers.** With 2,500 tokens the three cut runs finished, and two were right. Thinking mode would then score 2 of 5 on the multi-step problems and 17 of 20 in all, for 9,823 tokens. That is ahead of written steps in the total, and one answer behind them on the multi-step row.
- **The cut runs go round in circles.** In `rolls` the thinking writes "answer is 12" seven times, each time followed by one more check, and is cut off still checking. In `pencils` it works the same sum out again and again. Open both in the box in Play. That fits the repetition the page warns of. It does not prove that greedy decoding caused it.
- **`direct` and `steps` were greedy too.** For runs without thinking the page suggests sampling (`Temperature=0.7`, `TopP=0.8`, `TopK=20`) and gives no warning. So the three columns were not treated alike: only one was run against a warning.

What still stands, and what does not:

| Conclusion | Does it stand? |
|---|---|
| Direct was enough for lookups | Yes. All three were right, and thinking has to write tokens that direct does not. The exact counts are this setup's |
| Thinking mode scored highest on two-step problems and big sums | As recorded, yes, and under a setting said to hurt it. The margins are one and two problems, each run once |
| Written steps beat thinking on multi-step problems | No. 3 against 0 under our limit, 3 against 2 with more room. Not a difference to build on |
| Think and steps tie at 15, and think costs four times the tokens | Only in this setup. The score and the token count both depend on the limit and the decoding |
| An answer needs tokens before it; thinking is billed; a limit can leave no answer | Yes. These rest on how the model writes and on vendor documentation, not on our scores |

### Asking in words is not the same as leaving no room

In this lesson `direct` was forced: the reply was started with `Answer:`. That is a [[prefill]], and the hosted Claude models from 4.6 on refuse one. It was not our first definition. `direct` was first a sentence in the prompt asking for the number only. **We redefined it as the forced version after we saw the result below**, because that result looked like a problem with the wording and not a fair test of answering without working. So the `direct` column you scored was chosen with results in view, and the choice made `direct` look better: 8 of 20, where asking in words (the run below) got 1. One more way was recorded and dropped: asking in words for the answer line first and the explanation after. The model wrote the placeholder and did its working below it.

What happens when the same model is only told to skip the working?

<py-cell id="d1-told" title="Thinking off, told: Output only the final number" uses="reasoning_runs">
<script type="text/x-python" data-part="starter">
print(repr(ASKED["told"]))
for kind in KINDS:
    result = score("told", kind, runs=EXTRA_RUNS)
    replies = [EXTRA_RUNS["told"][p["id"]]["reply"][:28] for p in PROBLEMS if p["kind"] == kind]
    print(f"{kind:11} {result['right']}/5  {result['tokens']:4} tokens  {replies}")
</script>
</py-cell>

1 of 20. On the lookups and most word problems it gave a bare number, and every one was wrong: `2` days in a week. On most of the big sums it wrote out the whole sum, and one was right. On three word problems it started writing its working and was cut off at 60 tokens.

With the same sentence and thinking on, the model got 15 of 20, even under a decoding setting its makers advise against. The weights and the prompt are identical in those two runs. The only difference is whether tokens came before the answer. This is the cleanest evidence in the recording for the idea of this lesson. It is also one wording on one small model, and we would expect a larger model to answer a lookup directly.

### A step-by-step prompt on a model that is already thinking

<py-cell id="d2-both" title="Thinking on, and the steps prompt as well" uses="reasoning_runs">
<script type="text/x-python" data-part="starter">
for mode, runs in [("think", RUNS), ("think_steps", EXTRA_RUNS)]:
    result = score(mode, runs=runs)
    cut = sum(run["cut"] for run in runs[mode].values())
    by_kind = "  ".join(f"{kind} {score(mode, kind, runs=runs)['right']}/5" for kind in KINDS)
    print(f"{mode:12} {result['right']}/20  {result['tokens']:6} tokens  {cut} hit the limit   {by_kind}")
</script>
</py-cell>

With both, the model got 13 of 20 for 10,273 tokens, against 15 for 8,812 with thinking alone. Five runs hit the limit instead of three. It fixed `tank` and lost three of the big sums. One model, one sample, and both runs used greedy decoding and the 1,000-token limit, so the cut runs may again be our settings. Do not read "steps prompts hurt thinking models" into two answers. All this recording shows is that the extra instruction bought tokens and no accuracy here. The vendor advice above and the report by Meincke and colleagues say the same of larger models, on better evidence than ours.

### Exercise: vote over several samples

Greedy picking gives one reply. Sampling gives a different reply each time, and wrong working tends to go wrong in different ways while right working agrees. So: run the steps prompt several times, parse each answer, and take the most common one. Wang and colleagues named this [[self-consistency]] in 2022.

`VOTES` holds five sampled runs of the steps prompt for each of the ten harder problems. Write `vote`. A reply with no answer does not vote.

<py-cell id="d3-vote" title="Exercise · vote" uses="reasoning_runs">
<script type="text/x-python" data-part="starter">
from collections import Counter

def vote(replies):
    answers = [final_answer(reply) for reply in replies]
    answers = [a for a in answers if ____]               # a reply with no answer does not vote
    if not answers:
        return None
    return Counter(answers).most_common(1)[0][____]      # most_common(1) is [(answer, how_often)]

wanted = {p["id"]: p["answer"] for p in PROBLEMS}
voted_right = single_right = samples = tokens = 0
for pid, runs in VOTES.items():
    replies = [run["reply"] for run in runs]
    answers = [final_answer(reply) for reply in replies]
    winner = vote(replies)
    voted_right += winner == wanted[pid]
    single_right += sum(a == wanted[pid] for a in answers)
    samples += len(answers)
    tokens += sum(run["out"] for run in runs)
    print(f"{pid:8} wanted {wanted[pid]:6}  votes {answers}  ->  {winner}")
print(f"one sample: {single_right} of {samples} right.   voted: {voted_right} of {len(VOTES)} right, for {tokens} tokens.")
</script>
<script type="text/x-python" data-part="solution">
from collections import Counter

def vote(replies):
    answers = [final_answer(reply) for reply in replies]
    answers = [a for a in answers if a is not None]               # a reply with no answer does not vote
    if not answers:
        return None
    return Counter(answers).most_common(1)[0][0]      # most_common(1) is [(answer, how_often)]

wanted = {p["id"]: p["answer"] for p in PROBLEMS}
voted_right = single_right = samples = tokens = 0
for pid, runs in VOTES.items():
    replies = [run["reply"] for run in runs]
    answers = [final_answer(reply) for reply in replies]
    winner = vote(replies)
    voted_right += winner == wanted[pid]
    single_right += sum(a == wanted[pid] for a in answers)
    samples += len(answers)
    tokens += sum(run["out"] for run in runs)
    print(f"{pid:8} wanted {wanted[pid]:6}  votes {answers}  ->  {winner}")
print(f"one sample: {single_right} of {samples} right.   voted: {voted_right} of {len(VOTES)} right, for {tokens} tokens.")
</script>
<script type="text/x-python" data-part="check">
assert vote(["Answer: 4", "Answer: 5", "Answer: 4"]) == 4, f"Two replies say 4 and one says 5, so the vote is 4. You returned {vote(['Answer: 4', 'Answer: 5', 'Answer: 4'])!r}. most_common(1)[0] is the pair (answer, count): take its first item, [0]."
assert vote(["Answer: 0", "Answer: 0", "Answer: 7"]) == 0, "An answer of 0 is a real answer and must vote. `if a` drops it, because 0 counts as false. Test `a is not None`."
assert vote(["no number here", "Answer: <number>", "Answer: 6"]) == 6, "Replies with no answer must not vote. Here two have none and one says 6, so the vote is 6."
assert vote(["nothing", "nothing"]) is None, "When no reply has an answer, vote returns None."
assert [vote([r["reply"] for r in VOTES[p]]) for p in ["tank", "wages", "mul3x2"]] == [240, 110, 10063], f"For tank, wages and mul3x2 the votes are 240, 110 and 10063. Yours: {[vote([r['reply'] for r in VOTES[p]]) for p in ['tank', 'wages', 'mul3x2']]}."
</script>
<div data-hint>Keep an answer when <code>a is not None</code>. Do not write <code>if a</code>: the number 0 would be thrown away.</div>
<div data-hint><code>Counter(answers).most_common(1)</code> is a list with one pair, <code>(answer, count)</code>. The answer is <code>[0][0]</code>.</div>
</py-cell>

One sampled reply is right 27 times in 50. The vote is right on 7 of the 10 problems, for 7,282 tokens. One greedy steps run on the same ten was right on 6, for 1,407 tokens. Voting helped where the right answer was already the most common one (`mul3x2`: three votes of five), and did nothing where the model's usual answer was wrong (`wages`: three votes for 110). It fixes scatter. It cannot fix a mistake the model makes most of the time. It also multiplies the bill by the number of votes, and ten problems are too few to say more than that.

### Exercise: does the routing table hold on new problems?

The table from step 3 was chosen on the 20 problems. `HELD_OUT` has eight more, two of each kind, written before any of them was run. Score a fixed table on any set.

<py-cell id="d4-held" title="Exercise · the table on problems it was not chosen on" uses="reasoning_runs">
<script type="text/x-python" data-part="starter">
TABLE = {"lookup": "direct", "two-step": "think", "multi-step": "steps", "big-sum": "think"}   # from step 3

def routed(table, runs, problems):
    right = tokens = 0
    for problem in problems:
        try:
            mode = ____                                # the way this table gives for this problem's kind
        except KeyError as e:
            raise AssertionError(f"The table has no entry {e}. Its keys are kinds, such as 'lookup'. Look it up with the problem's kind, problem['kind'], not its id.")
        assert mode in runs, f"{mode!r} is not a way of answering. That is the problem's kind: look it up in the table, table[problem['kind']]."
        run = runs[mode][problem["id"]]
        right += final_answer(run["reply"]) == problem["answer"]
        tokens += run["out"]
    return {"right": right, "total": len(problems), "tokens": tokens}

ALWAYS_STEPS = {kind: "steps" for kind in KINDS}
for name, runs, problems in [("the 20", RUNS, PROBLEMS), ("held out", HELD_OUT_RUNS, HELD_OUT)]:
    print(f"{name:9} routed {routed(TABLE, runs, problems)}")
    print(f"{name:9} steps  {routed(ALWAYS_STEPS, runs, problems)}")
</script>
<script type="text/x-python" data-part="solution">
TABLE = {"lookup": "direct", "two-step": "think", "multi-step": "steps", "big-sum": "think"}   # from step 3

def routed(table, runs, problems):
    right = tokens = 0
    for problem in problems:
        try:
            mode = table[problem["kind"]]                                # the way this table gives for this problem's kind
        except KeyError as e:
            raise AssertionError(f"The table has no entry {e}. Its keys are kinds, such as 'lookup'. Look it up with the problem's kind, problem['kind'], not its id.")
        assert mode in runs, f"{mode!r} is not a way of answering. That is the problem's kind: look it up in the table, table[problem['kind']]."
        run = runs[mode][problem["id"]]
        right += final_answer(run["reply"]) == problem["answer"]
        tokens += run["out"]
    return {"right": right, "total": len(problems), "tokens": tokens}

ALWAYS_STEPS = {kind: "steps" for kind in KINDS}
for name, runs, problems in [("the 20", RUNS, PROBLEMS), ("held out", HELD_OUT_RUNS, HELD_OUT)]:
    print(f"{name:9} routed {routed(TABLE, runs, problems)}")
    print(f"{name:9} steps  {routed(ALWAYS_STEPS, runs, problems)}")
</script>
<script type="text/x-python" data-part="check">
assert routed({k: "direct" for k in KINDS}, RUNS, PROBLEMS) == {"right": 8, "total": 20, "tokens": 220}, "A table that sends every kind to direct should score 8 of 20 for 220 tokens. Look the mode up by the problem's kind: table[problem['kind']]."
assert routed(TABLE, RUNS, PROBLEMS) == {"right": 18, "total": 20, "tokens": 5016}, f"On the 20 problems the table scores 18 for 5,016 tokens. Yours: {routed(TABLE, RUNS, PROBLEMS)}."
assert routed(TABLE, HELD_OUT_RUNS, HELD_OUT) == {"right": 6, "total": 8, "tokens": 2534}, f"On the held-out problems it scores 6 of 8 for 2,534 tokens. Yours: {routed(TABLE, HELD_OUT_RUNS, HELD_OUT)}."
</script>
<div data-hint>The table is a dictionary from kind to way. The problem's kind is <code>problem["kind"]</code>.</div>
</py-cell>

On the 20 problems the table beat always-steps, 18 against 15. On the [[held-out set|held-out-set]] both get 6 of 8, and the table spends 2,534 tokens where always-steps spends 821. The three-problem lead was fitted to the set. What held on the new problems was the plain part: direct got both lookups right for 14 tokens, and no way got either multi-step problem. Eight problems cannot settle more.

### Another model, not trained to think

SmolLM2-1.7B-Instruct is a chat model with about three times the weights of Qwen3-0.6B and no thinking mode. The same 20 problems, `direct` and `steps`, recorded the same way:

<py-cell id="d5-other" title="SmolLM2-1.7B-Instruct on the same problems" uses="reasoning_runs">
<script type="text/x-python" data-part="starter">
for mode in ["direct", "steps"]:
    by_kind = "  ".join(f"{kind} {score(mode, kind, runs=OTHER_MODEL_RUNS)['right']}/5" for kind in KINDS)
    total = score(mode, runs=OTHER_MODEL_RUNS)
    print(f"{mode:7} {total['right']:2}/20  {total['tokens']:5} tokens   {by_kind}")
print()
print(OTHER_MODEL_RUNS["steps"]["tank"]["reply"])
</script>
</py-cell>

Direct: 6 of 20. Steps: 12 of 20. The pattern is the same as on the first model. Lookups are 5 of 5 both ways, and the two-step problems go from 1 to 5 once it writes its steps. On the multi-step problems it gets 0 of 5 either way: in the tank reply it adds the water that was lost to the water that was added. On these two small models, room to work let each use skill it had, and did not add skill. The larger model is also the worse one here, so do not rank models by their size.

### What written working is evidence of

In Experiment 2 the bus reply ended on a number its own working contradicted. Researchers have measured this on large models.

- Turpin and colleagues (2023) biased models toward a wrong multiple-choice answer, for example by reordering the options in the examples so that the answer was always "(A)". The models followed the bias and their written reasoning did not mention it. Their conclusion: such explanations "can systematically misrepresent the true reason for a model's prediction."
- Chen and colleagues (2025) did a similar test on reasoning models, with hints in the prompt. Where a model used a hint, its thinking said so in at least 1% of cases in most settings, "but the reveal rate is often below 20%".

What this means for you. Working is useful for debugging: it often shows the wrong step, as it did for `rolls` and `pencils`. It is not an audit trail. Do not show it to users as "why the model decided". Do not build a safety check that only reads it. And when a vendor returns a summary of the thinking, you are one more step from what was computed.

### Exercise: read the bill

Output tokens are what you pay most for, and what the user waits for. Two numbers make a bill comparable: tokens for each right answer, and tokens spent on runs that ended wrong or with no answer.

<py-cell id="d0-bill" title="Exercise · bill" uses="reasoning_runs" needs="s1-answer,s2-score">
<script type="text/x-python" data-part="starter">
def bill(mode, runs=RUNS, problems=PROBLEMS):
    result = score(mode, runs=runs, problems=problems)
    wasted = 0
    for problem in problems:
        run = runs[mode][problem["id"]]
        if ____:                                      # this run did NOT end on the wanted answer
            wasted += run["out"]
    per_right = ____ if result["right"] else None     # output tokens for each right answer
    return {"tokens": result["tokens"], "per_right": per_right, "wasted": wasted}

for mode in MODES:
    b = bill(mode)
    thinking = sum(run["thinking"] for run in RUNS[mode].values())
    print(f"{mode:7} {b['tokens']:5} tokens, {thinking:5} of them thinking | {b['per_right']:6.1f} per right answer | {b['wasted']:5} on wrong or missing answers")
</script>
<script type="text/x-python" data-part="solution">
def bill(mode, runs=RUNS, problems=PROBLEMS):
    result = score(mode, runs=runs, problems=problems)
    wasted = 0
    for problem in problems:
        run = runs[mode][problem["id"]]
        if final_answer(run["reply"]) != problem["answer"]:                                      # this run did NOT end on the wanted answer
            wasted += run["out"]
    per_right = result["tokens"] / result["right"] if result["right"] else None     # output tokens for each right answer
    return {"tokens": result["tokens"], "per_right": per_right, "wasted": wasted}

for mode in MODES:
    b = bill(mode)
    thinking = sum(run["thinking"] for run in RUNS[mode].values())
    print(f"{mode:7} {b['tokens']:5} tokens, {thinking:5} of them thinking | {b['per_right']:6.1f} per right answer | {b['wasted']:5} on wrong or missing answers")
</script>
<script type="text/x-python" data-part="check">
_b = bill("think")
assert isinstance(_b, dict) and set(_b) == {"tokens", "per_right", "wasted"}, "bill should return the dictionary with tokens, per_right and wasted."
assert _b["wasted"] != 4675, "wasted came out as 4,675: those are the tokens of the runs that were RIGHT. The condition must be true for a wrong or missing answer: final_answer(run['reply']) != problem['answer']."
assert _b["wasted"] != 3000, "wasted came out as 3,000: only the three runs that were cut off and gave no answer. A run that ended on a wrong number is wasted too. Compare with the wanted answer: final_answer(run['reply']) != problem['answer']."
assert _b["wasted"] == 4137, f"think spent 4,137 tokens on its five runs that were wrong or had no answer. You got {_b['wasted']}."
assert _b["per_right"] is not None and abs(_b["per_right"] - 440.6) > 0.1, "per_right is 440.6: you divided by all 20 problems. Divide by the right answers: result['tokens'] / result['right']."
assert _b["per_right"] > 1, "per_right is below 1: the division is upside down. It is tokens divided by right answers."
assert abs(_b["per_right"] - 587.5) < 0.1, f"think needs about 587.5 tokens for each right answer (8,812 / 15). You got {_b['per_right']}."
assert abs(bill("direct")["per_right"] - 27.5) < 0.01 and bill("direct")["wasted"] == 116, f"direct should be 27.5 per right answer and 116 wasted. Yours: {bill('direct')}."
</script>
<div data-hint>A run is wrong when <code>final_answer(run["reply"]) != problem["answer"]</code>. A missing answer is <code>None</code>, which is also not equal.</div>
<div data-hint><code>result["tokens"] / result["right"]</code></div>
</py-cell>

In this recording thinking mode needed four times the tokens of written steps for each right answer, and 47% of its tokens went on five runs that gave nothing usable. Both numbers come from runs made with greedy decoding and a 1,000-token limit, against the advice of the model's makers. They are this setup's bill, not the price of thinking.

### What it costs in money and time

Here output tokens set most of both.

$$\text{cost} = \frac{\text{output tokens} \times \text{output price}}{1{,}000{,}000} \qquad \text{wait} \approx \frac{\text{output tokens}}{\text{tokens per second}}$$

Take the per-right-answer numbers from the exercise above and a price of $20 per million output tokens, which is the list price of Claude Opus 5.6 on 25 December 2026. The token counts are the small model's, under our settings, so this is an illustration of the arithmetic. It is not a forecast for Opus, and not a measure of what thinking costs.

| Way | Tokens per right answer | Cost per right answer at $20 per million | Wait at 50 tokens a second |
|---|---|---|---|
| direct | 27.5 | $0.00055 | 0.6 s |
| steps | 146.5 | $0.00293 | 2.9 s |
| think | 587.5 | $0.01175 | 11.8 s |

The 50 tokens a second is an assumed round number. Measure your own.

The wait has a second part that the total hides. With written steps, the first token arrives at once and the user can watch the working. With hidden thinking and no summary streamed, the user sees nothing until the thinking ends: for `days` that is 99 tokens of silence before `7`. If you stream replies, time to the first visible token is the number to watch, and a product may need a "thinking" indicator.

### Common bugs, and how to find them

| Symptom | Likely cause | How to check |
|---|---|---|
| Empty reply, stop reason says the limit was reached | The output limit was spent on thinking | Compare thinking tokens in `usage` with the limit. Raise the limit or lower the effort |
| Accuracy fell after "improving" the prompt with "think step by step" | The model already thinks; the instruction added tokens and changed the format | Run both prompts on the fixed set and compare tokens and failures by kind |
| Score jumps when the parser changes | The parser, not the model, was being measured | Print the replies the two parsers disagree on and read them |
| Right working, wrong final line | The answer was written before the working, or copied from an earlier line | Check the order the prompt asks for. Put the answer last |
| A request is declined with a refusal about reasoning | The prompt asks the model to write its reasoning in the output | Ask for a short explanation or evidence instead, or read the thinking summary |
| Costs doubled with no change to prompts | A new model or a new default effort thinks more | Log thinking tokens per request and compare before and after |
| Easy requests feel slow | The model thinks before trivial replies | Lower the effort for those requests, or route them to a smaller model |

### In production

- **Effort is a per-route setting.** Classification and extraction usually want the lowest level that passes. Planning and debugging want more. Set it per endpoint, not once for the application.
- **Changing effort mid-conversation can cost you the cache.** Anthropic: changing the top-level effort between requests "can invalidate all or part of the prompt cache". Pick a level per conversation unless your platform supports a per-message change.
- **Thinking can come back as input.** On current Claude models, earlier thinking stays in the conversation and is billed as input at its full length, even when you were shown a summary. Other models and vendors differ.
- **Latency has a long tail.** Some thinking runs take far longer than the typical one. Set a timeout and decide what the user sees when it fires.
- **Keep the three numbers together in your logs**: right or wrong, output tokens, thinking tokens. A regression in any one is a regression.
- **Re-run the comparison when the model changes.** Which way scores highest on which kind can move with every model and every setting, and Anthropic's own pages say to run the effort sweep again.

### Harder exercises

1. Change `route` so that it accepts a way that is at most one answer worse if it uses less than half the tokens. What does the table become, and what does it cost on the held-out set?
2. Write `under_limit` for the steps runs, with limits of 64, 128 and 256. Why does a cut steps reply sometimes still score as right, when a cut thinking reply never does?
3. In `VOTES`, how many votes are needed before the result stops changing? Score the vote over the first one, three and five samples.

### Interview questions

**Why can "think step by step" change the answer, when the model's weights are the same?**
Each token is computed in one pass from the tokens before it. Written steps put intermediate results into the text, so the pass that writes the answer only has to do the last small step. Without them the whole chain must fit in one pass.

**Your service uses a reasoning model and replies are sometimes empty. What do you check?**
The stop reason and the usage. If the output limit was reached and most output tokens were thinking, the model ran out of room before the answer. Raise the limit, lower the effort, and make the code treat an empty reply as a failure.

**When would you not ask for reasoning?**
When there is nothing to work out: lookups, simple classification, extraction. It adds tokens and delay for no gain. Also on a model that already thinks, where OpenAI says the instruction is unnecessary for its reasoning models, and on models that decline requests to write their reasoning out.

**A teammate wants to show the model's reasoning to users as the explanation for a decision. What do you say?**
Written reasoning is not guaranteed to be how the answer was produced. Studies found models leaving out the real cause of an answer, and in this lesson's recording a reply's last line contradicts its own working. Show evidence that can be checked instead: the source text, the rule applied, the numbers.

**How do you decide between a bigger effort setting and a bigger model?**
Measure both on a fixed set, by kind of problem, with right answers and output tokens side by side. Use each model's recommended settings, or the comparison is unfair, as ours was to thinking mode. Room to work helps when the model has the skill and lacks the room. Written steps did not help the model that set the tank problem up wrongly.

**What is self-consistency, and when is it worth its cost?**
Sample several step-by-step replies and take the most common answer. It removes scatter, at several times the tokens. It is worth it when single samples are often right and occasionally wrong, and useless when the usual answer is the wrong one.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="tokens written before the answer">

A model gets a four-step problem wrong when it must answer at once, and right when it writes its steps first. The weights are the same. What changed?

<div slot="answer">

The tokens before the answer. Each token is computed from the ones already written, so written steps put the intermediate results where the answer can read them. Working written after the answer is too late.

</div>
</recall-q>
<recall-q id="r2">

In this lesson's recording, thinking mode got 0 of 5 on the multi-step problems. What happened in those runs, and why is that not a finding about thinking in general?

<div slot="answer">

Three runs were still thinking at the 1,000-token limit and gave no answer, and two answered wrong. It is not a general finding because of how we ran it: with greedy decoding, which the model's makers say not to use in thinking mode because it can cause "performance degradation and endless repetitions", and with a limit far below what they recommend. With 2,500 tokens the three cut runs answered and two were right. It is one small model, each run made once, in a setup that was unfair to thinking mode.

</div>
</recall-q>
<recall-q id="r3">

A request to a model that thinks comes back with no text. What happened, what were you billed, and what do you change?

<div slot="answer">

Most likely the output limit was reached while the model was still thinking. Thinking tokens are output tokens, so you are billed for all of them. Set the limit for thinking plus answer or lower the effort, and have the code treat an empty reply as a failure.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="karpathy-deep-dive-tokens-to-think,wei-chain-of-thought,kojima-zero-shot-cot,sprague-to-cot-or-not,meincke-decreasing-value-cot,turpin-unfaithful-cot,chen-reasoning-models-say,anthropic-adaptive-thinking,anthropic-effort,anthropic-prompting-best-practices,openai-reasoning-best-practices,openai-reasoning-guide,gemini-thinking-docs,qwen3-0-6b-card,anthropic-claude-code-quality-postmortem"></res-list>
