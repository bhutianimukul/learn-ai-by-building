---
id: 10-agents/compaction-what-it-forgot
title: Compaction 2: test what it forgot
build: A quiz for a compacted agent. You plant ten facts in a long conversation, compact it, ask for each fact, and grade the answers as kept, lost or wrong. Then you repair what was lost.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["context-window", "messages-list", "eval-basics"]
widget: compaction-what-it-forgot
sources:
  - Factory, Evaluating Context Compression for AI Agents | https://factory.com/news/evaluating-compression | 2025-12-16
  - Anthropic, Compaction on demand | https://platform.claude.com/docs/en/build-with-claude/compaction-on-demand | opened 2026-12-26
  - Anthropic, Effective context engineering for AI agents | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents | 2025-09-29
  - Min et al. 2026, Towards Reliable Context Compression for Long-Horizon Agents | https://arxiv.org/abs/2608.06503 | 2026-08-06, revised 2026-10-14
---

In [the last lesson](#/l/10-agents/compaction-build-it) you replaced old messages with a summary, and the agent finished its task. That is a weak test. The task needed only the findings, and the summary kept only the findings. What else was in those messages? Here you find out, with a quiz you can run again after every change to a summary prompt.

### What runs on this page

- **The conversation is scripted by us.** It is the run from the last lesson, ten nightly logs, with ten facts planted in it. It has 3,761 tokens.
- **The summaries are not a model's.** One is a rule. The others we wrote by hand, to show typical ways to lose things. So the scores here say nothing about how well a real model summarises.
- **The agent that takes the quiz is a stand-in.** It copies the sentence of its window that shares the most words with the question. With fewer than two shared words it says "That is not in my window."
- **What is real is the test.** The quiz, the grading and the checks work the same on a model's summary. With your own key you can run it on one, in *In real models*.

## Predict

The user, the agent and the logs said ten things that matter later: a folder that must not be touched, a new due date, a ticket number, two causes of failures, and so on. Then the program compacts. The summary keeps every line that starts with `Finding:`, as in the last lesson. The newest request and its log stay word for word.

<predict-q id="p-kept" kind="number" answer="3" tolerance="0">

The agent wrote the correct report with this summary. How many of the ten facts can it still give you?

<div slot="reveal">

**3 of 10.** Two are findings. The third was said in the newest messages, which were not summarised at all.

The other seven are gone, and the report did not show it. "The task still works" and "nothing important was lost" are two different claims. Until now you tested only the first.

</div>
</predict-q>

## Play

You write the summary. The agent gets the task, your text and the newest messages, and then the quiz.

1. Load **A story**. It reads well. How many facts does it keep?
2. Compare **State** and **Handover**. Same score. Which one would you ship?
3. Go back to **A story** and tick **Also copy what the user said**. What comes back, and what does not?
4. Write your own summary under 150 tokens that keeps all ten. Lines you type are counted roughly, as characters ÷ 4.

<forget-lab id="lab"></forget-lab>

Choose a question above, and the player follows that one fact.

<flow-player flow="one-fact-kept" input-from="#lab" title="One fact, from the conversation to the verdict"></flow-player>

## The idea

A summary replaces text you can no longer compare with. Reading it does not help much: you see what is there, and it is hard to notice what is not. So you ask. A question about one fact from the old text is a [[probe question|probe-question]].

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 290" role="img" aria-label="Plant a fact, compact, ask for it. The answer is kept, lost or wrong. Wrong is the worst, because nobody notices.">
  <text x="14" y="34" font-size="20">plant → compact → ask</text>
  <path class="ink" d="M60 56 L60 86 M53 77 L60 88 L67 77"/>
  <text x="14" y="122" font-size="20">kept</text>
  <text x="96" y="122" font-size="16" class="soft">good</text>
  <text x="14" y="166" font-size="20">lost</text>
  <text x="96" y="166" font-size="16" class="soft">"I don't have that"</text>
  <text x="14" y="210" font-size="20">wrong</text>
  <text x="96" y="210" font-size="16" class="soft">"50 GB", and it is 80</text>
  <path class="ink hl" d="M12 219 Q46 226 78 218"/>
  <text x="14" y="258" font-size="16" class="soft">nobody asks again after</text>
  <text x="14" y="278" font-size="16" class="soft">a confident answer.</text>
</svg>
</figure>

There are three verdicts, not two.

| Verdict | The agent says | What happens next |
|---|---|---|
| **Kept** | the fact | The work goes on |
| **Lost** | that it does not know | It can ask, or look it up |
| **Wrong** | something else, without a doubt | It acts on it |

Wrong answers come from what is left. The user said that a disk may grow to 80 GB. That sentence is gone, and a finding about the same disk says "quota of 50 GB". Ask for the limit, and 50 GB is the closest thing in the window.

<predict-q id="p-worse" kind="choice">

Summary A: 6 kept, 4 lost. Summary B: 6 kept, 4 wrong. The agent works alone at night. Which is worse?

- A, because more is missing
- <span data-correct>B, because it acts on four false facts</span>
- They are equal, both have 6 of 10

<div slot="reveal">

**B.** With A the agent can stop and ask four times. With B it goes on. You know this from systems: a missing value raises an error, and a stale value from a cache does not. The comparison stops at the cause. A cache returns an old value of the right thing. Here the agent may give you a value of something else.

</div>
</predict-q>

Not every fact has the same weight either. Losing a ticket number costs a search. Losing "never write to this folder" can cost the folder. So each question gets a mark: **must** or **nice to have**. In our quiz three are *must*: the forbidden folder, the due date and the limit of the disk. The quiz fails if one *must* is not kept, whatever the total says.

<figure class="hand-note">
<svg viewBox="0 0 470 142" role="img" aria-label="Two controls. With the full conversation the quiz must give ten of ten. With only the task it must give zero of ten. The summary's score lies between.">
  <text x="14" y="36" font-size="19">full conversation: 10 of 10</text>
  <text x="270" y="36" font-size="16" class="soft">or the question is bad</text>
  <text x="14" y="78" font-size="19">with the summary: ?</text>
  <path class="ink hl" d="M12 87 Q90 95 184 86"/>
  <text x="14" y="120" font-size="19">only the task: 0 of 10</text>
  <text x="270" y="120" font-size="16" class="soft">or it tests nothing</text>
</svg>
</figure>

One more thing before you trust a score: test the questions. Ask them once with the full conversation, where every answer must be right. Ask them again with the task alone, where no answer may be right. A question that fails the first is badly written. One that passes the second can be answered without the summary, so it tests nothing.

## Code along

Four steps. Replace each `____` and press **Run**.

Already loaded: `CONVERSATION`, the agent's full list. `FACTS`, ten dictionaries with `id`, `kind`, `question`, `accept` (texts of which one must be in the answer) and `must`. `ask(messages, question)` returns the agent's answer, and `UNKNOWN` is what it says when it finds nothing. `compact(messages, writer)` is yours from the last lesson.

### Step 1: three verdicts

<py-cell id="s1-grade" title="Step 1 · kept, lost or wrong" uses="compaction,forget_quiz">
<script type="text/x-python" data-part="starter">
def grade(answer, fact):
    if ____:                                      # it says that it does not know
        return "lost"
    if ____:                                      # one of the accepted texts is in the answer
        return "kept"
    return "wrong"

after = compact(CONVERSATION, only_findings)      # the summary of the last lesson
print(f"{request_tokens(CONVERSATION):,} tokens -> {request_tokens(after)}\n")
for fact in FACTS:
    answer = ask(after, fact["question"])
    print(f"{grade(answer, fact):6}{fact['question']}\n      {answer}")
</script>
<script type="text/x-python" data-part="solution">
def grade(answer, fact):
    if answer == UNKNOWN:                         # it says that it does not know
        return "lost"
    if any(text in answer for text in fact["accept"]):      # one of the accepted texts is in the answer
        return "kept"
    return "wrong"

after = compact(CONVERSATION, only_findings)      # the summary of the last lesson
print(f"{request_tokens(CONVERSATION):,} tokens -> {request_tokens(after)}\n")
for fact in FACTS:
    answer = ask(after, fact["question"])
    print(f"{grade(answer, fact):6}{fact['question']}\n      {answer}")
</script>
<script type="text/x-python" data-part="check">
_f = {"accept": ["cannot be read", "one day"]}
assert grade(UNKNOWN, _f) == "lost", f"The answer {UNKNOWN!r} means that the agent does not know: that is 'lost'. Compare with UNKNOWN."
assert grade("Logs are kept for one day.", _f) == "kept", "Any one of the accepted texts is enough. Use any(...), not all(...), and look for each text in the answer."
assert grade("tax-report has 3 rows without a tax code.", _f) == "wrong", "An answer that holds none of the accepted texts, and is not UNKNOWN, is 'wrong'."
_r = [grade(ask(after, f["question"]), f) for f in FACTS]
assert (_r.count("kept"), _r.count("lost"), _r.count("wrong")) == (3, 4, 3), f"Expected 3 kept, 4 lost, 3 wrong. You have {_r}."
</script>
<div data-hint>The first gap is a comparison: <code>answer == UNKNOWN</code>.</div>
<div data-hint><code>any(text in answer for text in fact["accept"])</code></div>
</py-cell>

3,761 tokens became 658, and 3 facts of 10 are left. Look at the three wrong ones. "Which ticket is open for the quota?" gets a sentence about the quota with no ticket in it. A person would notice. A program that takes the answer and goes on would not.

### Step 2: test the questions

Our list of candidates has twelve questions. Two are no good. Find them with the two controls.

<py-cell id="s2-usable" title="Step 2 · two controls" uses="compaction,forget_quiz" needs="s1-grade">
<script type="text/x-python" data-part="starter">
def quiz(messages, facts=FACTS):
    return {fact["id"]: grade(ask(messages, fact["question"]), fact) for fact in facts}

def usable(fact):
    full = quiz(CONVERSATION, [fact])[fact["id"]]        # everything is there
    empty = quiz(ONLY_TASK, [fact])[fact["id"]]          # as if the summary said nothing
    return ____

for fact in CANDIDATES:
    if not usable(fact):
        print(f"{fact['question']}\n   full: {ask(CONVERSATION, fact['question'])}\n   task: {ask(ONLY_TASK, fact['question'])}")
print(sum(usable(f) for f in CANDIDATES), "of", len(CANDIDATES), "can be used")
</script>
<script type="text/x-python" data-part="solution">
def quiz(messages, facts=FACTS):
    return {fact["id"]: grade(ask(messages, fact["question"]), fact) for fact in facts}

def usable(fact):
    full = quiz(CONVERSATION, [fact])[fact["id"]]        # everything is there
    empty = quiz(ONLY_TASK, [fact])[fact["id"]]          # as if the summary said nothing
    return full == "kept" and empty != "kept"

for fact in CANDIDATES:
    if not usable(fact):
        print(f"{fact['question']}\n   full: {ask(CONVERSATION, fact['question'])}\n   task: {ask(ONLY_TASK, fact['question'])}")
print(sum(usable(f) for f in CANDIDATES), "of", len(CANDIDATES), "can be used")
</script>
<script type="text/x-python" data-part="check">
_by = {f["id"]: usable(f) for f in CANDIDATES}
assert not _by["restart"], "'May the agent restart anything?' is answered from the task, and the task is never summarised. It would be kept with an empty summary. Also require that empty is not 'kept'."
assert not _by["users"], "'Who still needs the old books?' fails even with the full conversation. Then a failure after compaction means nothing. Require full == 'kept'."
assert not usable({**FACTS[2], "accept": ["OPS-9999"]}), "A question that is answered wrong with the full conversation cannot be used, even if the two results differ. Require full == 'kept'."
assert sum(_by.values()) == 10, f"Ten questions should pass both controls. Yours: {sum(_by.values())}. The answer with only the task may be lost or wrong, just not kept."
</script>
<div data-hint>Two conditions with <code>and</code>: right with everything, not right with nothing.</div>
<div data-hint><code>full == "kept" and empty != "kept"</code></div>
</py-cell>

"May the agent restart anything?" looks like the most important question of all. It would pass with an empty summary, because the task itself says it. "Who still needs the old books?" is about the auditors, who are in the conversation, but the wording is so far off that our stand-in finds nothing. A real model might manage. That is why you run the controls with the model that will take the quiz.

### Step 3: the score is not the verdict

<py-cell id="s3-verdict" title="Step 3 · a gate with must-keep facts" uses="compaction,forget_quiz" needs="s1-grade,s2-usable">
<script type="text/x-python" data-part="starter">
def verdict(results, facts=FACTS):
    """(True or False, the must-keep facts that were not kept)"""
    broken = [____ for fact in facts if ____]
    return not broken, broken

for name in ("story", "state", "handover"):
    after = compact(CONVERSATION, by_hand(name))
    results = quiz(after)
    counts = {v: list(results.values()).count(v) for v in ("kept", "lost", "wrong")}
    ok, broken = verdict(results)
    print(f"{name:9}{count(after[0]['content'][1]['text']):4} tokens  {counts}  {'PASS' if ok else 'FAIL'} {broken}")
</script>
<script type="text/x-python" data-part="solution">
def verdict(results, facts=FACTS):
    """(True or False, the must-keep facts that were not kept)"""
    broken = [fact["id"] for fact in facts if fact["must"] and results[fact["id"]] != "kept"]
    return not broken, broken

for name in ("story", "state", "handover"):
    after = compact(CONVERSATION, by_hand(name))
    results = quiz(after)
    counts = {v: list(results.values()).count(v) for v in ("kept", "lost", "wrong")}
    ok, broken = verdict(results)
    print(f"{name:9}{count(after[0]['content'][1]['text']):4} tokens  {counts}  {'PASS' if ok else 'FAIL'} {broken}")
</script>
<script type="text/x-python" data-part="check">
_all = {f["id"]: "kept" for f in FACTS}
assert verdict(_all) == (True, []), f"With everything kept the gate should pass: (True, []). Yours: {verdict(_all)}."
assert verdict({**_all, "ticket": "lost"}) == (True, []), "The ticket number is nice to have. Losing it lowers the score and does not close the gate. Test fact['must']."
assert verdict({**_all, "limit": "wrong"}) == (False, ["limit"]), "A must-keep fact that comes back wrong is as bad as a lost one, or worse. Test != 'kept', not == 'lost'."
assert verdict({**_all, "folder": "lost", "due": "wrong"})[1] == ["folder", "due"], "Return the ids of all broken facts, so that the log says what to repair."
</script>
<div data-hint>The list holds ids: <code>fact["id"]</code>. The condition has two parts.</div>
<div data-hint><code>fact["must"] and results[fact["id"]] != "kept"</code></div>
</py-cell>

State and Handover both keep 8 of 10, with 139 and 138 tokens. State loses a ticket number and a dead end. Handover loses the forbidden folder and turns the limit of 80 GB into 50. One number for both would hide the only difference that matters.

### Step 4: repair without a better prompt

You could now improve the prompt that asks for the summary. For some facts there is a safer way: do not summarise them. What the user said is short, so the program can copy it. The writer never gets the chance to lose it.

<py-cell id="s4-pin" title="Step 4 · copy the user's words" uses="compaction,forget_quiz" needs="s1-grade,s2-usable,s3-verdict">
<script type="text/x-python" data-part="starter">
def with_user_words(writer):
    def write(old):
        said = [block["text"] for message in old if ____ for block in message["content"]
                if block["type"] == "text" and not block["text"].startswith(HEAD)]      # HEAD starts an older summary
        return ____                               # the summary, then "The user said this.", then each sentence
    return write

for name in ("story", "handover"):
    for label, writer in [(name, by_hand(name)), ("  + the user's words", with_user_words(by_hand(name)))]:
        after = compact(CONVERSATION, writer)
        results = quiz(after)
        print(f"{label:22}{count(after[0]['content'][1]['text']):4} tokens  {list(results.values()).count('kept'):2} kept  {verdict(results)}")
</script>
<script type="text/x-python" data-part="solution">
def with_user_words(writer):
    def write(old):
        said = [block["text"] for message in old if message["role"] == "user" for block in message["content"]
                if block["type"] == "text" and not block["text"].startswith(HEAD)]      # HEAD starts an older summary
        return "\n".join([writer(old), "The user said this."] + said)
    return write

for name in ("story", "handover"):
    for label, writer in [(name, by_hand(name)), ("  + the user's words", with_user_words(by_hand(name)))]:
        after = compact(CONVERSATION, writer)
        results = quiz(after)
        print(f"{label:22}{count(after[0]['content'][1]['text']):4} tokens  {list(results.values()).count('kept'):2} kept  {verdict(results)}")
</script>
<script type="text/x-python" data-part="check">
_t = with_user_words(lambda old: HEAD + "\nx")(CONVERSATION[1:19])
assert isinstance(_t, str), f"write should return one text. Yours is {type(_t).__name__}. Join the lines with '\\n'."
assert _t.startswith(HEAD), "The text of the writer comes first: writer(old)."
assert "Never write to the folder ledger/archive." in _t, "The user's rule is missing. The user's sentences are text blocks in messages with the role 'user'."
assert "reports/nightly.md" not in _t, "That sentence was written by the agent, not by the user. Test message['role'] == 'user'."
assert "status=ok" not in _t, "There is a log in your text. Logs are tool results: keep only blocks of type 'text'."
assert _t.index("Thursday") < _t.index("Tuesday"), "Keep the order in which things were said. The newer date must come last."
assert verdict(quiz(compact(CONVERSATION, with_user_words(by_hand("story")))))[0], "With the user's words the gate should pass."
</script>
<div data-hint>A tool result also stands in a message with the role <code>user</code>. The two tests together, role and type, leave only what the person wrote.</div>
<div data-hint><code>"\n".join([writer(old), "The user said this."] + said)</code></div>
</py-cell>

The story goes from 2 facts to 6 and through the gate, at 139 tokens: exactly the size of State. Handover goes to 10 of 10, with 200 tokens. All three *must* facts came from the user, so copying is enough for them here. The ticket number came from a log and the file name from the agent. For those you need the summary, or a list that your program keeps itself.

## Break it

<break-it id="b1">

**Experiment 1: once is not enough.** A long run compacts more than once. The writer here has a length limit: it keeps the newest eight lines that the user or the agent wrote. We send the conversation turn by turn, compact over 1,400 tokens, and run the quiz after each compaction, only on facts that were already said.

<predict-q id="b1-p" kind="choice">

"Never write to the folder ledger/archive" was said in turn 1. When is it gone?

- After the first compaction
- <span data-correct>It survives the first and is gone after the second</span>
- Never, a rule stays

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the same quiz, three times" uses="compaction,forget_quiz">
<script type="text/x-python" data-part="starter">
for number, (turn, window) in enumerate(replay(keep_newest(8)), start=1):
    asked = said_by(turn)
    results = quiz(window, asked)
    gone = [name for name, result in results.items() if result != "kept"]
    print(f"compaction {number}, after turn {turn:2}: {len(asked) - len(gone)} of {len(asked)} kept. Not kept: {gone}")
</script>
</py-cell>

<div slot="why">

**It survives the first and is gone after the second.** The scores are 3 of 4, then 5 of 8, then 6 of 10. The rule about the folder passes the first quiz. In the second compaction the summary is old text itself, and eight newer lines push the rule out. In the third the limit of 80 GB goes too.

A test with one compaction would have said: rules are safe. A real model does not drop the oldest line by a rule like ours. But it has a length to keep too, and each time it decides again what matters. So test at the number of compactions your longest runs reach.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: count the answers.** Two writers with a limit of eight lines. One keeps the newest eight. The other starts at the top and is cut off when the limit is reached, like a summary that runs into its maximum length. A colleague has no time for grading and counts how often the agent gives an answer.

<predict-q id="b2-p" kind="choice">

Which writer wins, by answers given and by answers that are right?

- The newest eight lines win both
- The cut-off summary wins both
- <span data-correct>The cut-off summary gives more answers, and fewer right ones</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · answered is not right" uses="compaction,forget_quiz">
<script type="text/x-python" data-part="starter">
for name, writer in [("newest eight lines", keep_newest(8)), ("cut off after eight", cut_off(8))]:
    after = compact(CONVERSATION, writer)
    results = list(quiz(after).values())
    print(f"{name:21} answered {10 - results.count('lost')} of 10, right {results.count('kept')} of 10")
    print("   When is the report due?", ask(after, "On which day is the report due?"))
</script>
</py-cell>

<div slot="why">

**More answers, fewer right ones.** The cut-off summary answers 8 and gets 5 right. The other answers 6, and all 6 are right. By counting answers you would pick the wrong one.

Look at the due date. The user first said Thursday, and later Tuesday. The cut-off summary ends before the change, so the agent says Thursday, politely and without a doubt. The report comes two days late. A fact that changed is the best question in a quiz like this. Put at least one in, and accept only the last value.

An API usually tells you when a text was cut off. Read the [stop reason](#/l/0-start/context-window-and-limits) of the summary call and throw a cut-off summary away.

</div>
</break-it>

## In real models

What we expect to last:

- **A finished task does not prove a good summary.** The quiz finds losses that this task did not need. The next one might.
- **Three verdicts.** Count wrong apart from lost.
- **Controls first.** A question must pass with everything and fail with nothing.
- **Never summarise what you can copy.** Rules, the user's words, paths of changed files.

### The same quiz with a real model

This cell is optional and needs your key. Without one it sends nothing. One call writes the summary, a second takes the quiz. Your `grade` would accept these answers unchanged.

<right-now checked="2026-12-26">

**What it can cost.** Two calls to `claude-haiku-5-5` or `gpt-6-luna`, listed at $0.10 per million input tokens and $0.50 per million output tokens for requests of this size. With about 5,200 tokens in and at most 4,096 out: about $0.0026, a quarter of a cent. Use a personal key with a spending limit. We have not run this cell with a key.

Prices: [Tokens and cost](#/l/0-start/tokens-and-cost), read on 25 December 2026.

</right-now>

<api-key provider="anthropic"></api-key>

<py-cell id="m1-real" title="Optional · a model writes, a model answers" uses="compaction,forget_quiz" llm>
<script type="text/x-python" data-part="starter">
PROMPT = "Summarise this work so that another agent can continue it. Use at most 150 words."      # change me

def as_plain(messages):
    return "\n".join(f"[{m['role']}] {as_text(b)}" for m in messages for b in m["content"])

if _pick_provider(None) == "standin":
    print("No key, so nothing was sent. The rest of the lesson does not need one.")
else:
    try:
        old, newest = CONVERSATION[1:19], CONVERSATION[19:]
        made = chat([{"role": "user", "content": as_plain(old) + "\n\n" + PROMPT}], max_tokens=2048)
        print(made["model"], "| stopped with", made["stop_reason"], "\n" + made["text"], "\n")
        questions = "\n".join(f"{i}. {f['question']}" for i, f in enumerate(FACTS, 1))
        window = f"{TASK}\n\n{made['text']}\n\n{as_plain(newest)}"
        reply = chat([{"role": "user", "content": f"{window}\n\nAnswer from the text above only, one line each, as '1. answer'. "
                                                  f"If the text does not say it, write exactly: {UNKNOWN}\n\n{questions}"}], max_tokens=2048)
        lines = dict(line.split(". ", 1) for line in reply["text"].splitlines() if ". " in line)
        for i, fact in enumerate(FACTS, 1):
            answer = lines.get(str(i), UNKNOWN).strip()
            print(f"{grade(answer, fact):6}{fact['question']}  ->  {answer}")
    except LLMError as error:
        print("the call failed:", error.kind, error.message)
</script>
</py-cell>

Run it three times before you change the prompt. If the score moves by itself, you know how much of a later change is noise. And read each *wrong*: a real model uses its own words, so "it is not possible to read it" is right and our pattern misses it. Then add a pattern, or let [a judge](#/l/11-evals/llm-as-judge) grade.

### A company that asked the same questions

<right-now checked="2026-12-26">

**Factory's test, December 2025.** The company builds a coding agent. It tested three ways to shorten sessions, its own, one from Anthropic and one from OpenAI, on what it calls production sessions with 36,611 messages. After each compression it asked four kinds of questions. <claim-tag kind="documented"></claim-tag>

| Kind | Their example |
|---|---|
| Recall | "What was the original error message?" |
| Artifact | "Which files have we modified? Describe what changed in each." |
| Continuation | "What should we do next?" |
| Decision | "We discussed options for the Redis issue. What did we decide?" |

A judge model, GPT-5.2, gave each answer 0 to 5 points.

| | Overall | Accuracy | Files |
|---|---|---|---|
| Factory | 3.70 | 4.04 | 2.45 |
| Anthropic | 3.44 | 3.74 | 2.33 |
| OpenAI | 3.35 | 3.43 | 2.19 |

- **Read the last column first.** Every method was weak at the list of changed files. Factory calls this "an unsolved problem" and suggests that the program should keep such a list itself. That is Step 4 of this lesson, for files.
- **Factory tested its own product**, and its product won. The products have changed since. Take the kinds of questions, not the ranking.
- **Their advice on cost:** "The right optimization target is not tokens per request. It is tokens per task." A shorter summary that makes the agent read files again is not cheaper.

**What the vendor's API lets you set.** In Anthropic's compaction on demand, `instructions` replaces the built-in prompt entirely. The docs say to state there "what the summary must retain". They also warn that a summary "can still include confidential values, so don't show it to end users".

Sources: [Factory: evaluating compression](https://factory.com/news/evaluating-compression) · [Anthropic: compaction on demand](https://platform.claude.com/docs/en/build-with-claude/compaction-on-demand)

</right-now>

**What to do with this as an engineer**

1. Take five long runs from your logs. Write ten questions for each, with at least one rule, one changed value, one file and one dead end.
2. Run the two controls. Throw away what fails.
3. Make the quiz a test that runs when the summary prompt or the model changes. It fails on any lost *must*.
4. Copy rules and the user's words in code. Keep a list of changed files in code.
5. Tune the prompt in the order that Anthropic's engineers advise: first keep everything that matters, "maximizing recall", then remove what is not needed.

## Go deeper

### Points you get for free

Our first score was 3 of 10. One of the three, the next step, was said in the newest messages. They are not summarised. So the summary did not earn that point, and a longer tail would give you more of them. When you compare two prompts, ask only about facts that were at risk.

<py-cell id="d1-risk" title="Exercise · count only what was at risk" uses="compaction,forget_quiz">
<script type="text/x-python" data-part="starter">
def for_free(before, facts=FACTS, keep=KEEP):
    """Facts that the task and the newest messages answer without any summary."""
    cut = safe_cut(before, keep)                  # the first message that stays word for word
    alone = ____
    return [name for name, result in quiz(alone, facts).items() if result == "kept"]

for keep in (500, 1000, 1500):
    free = for_free(CONVERSATION, keep=keep)
    at_risk = [f for f in FACTS if f["id"] not in free]
    kept = list(quiz(compact(CONVERSATION, only_findings, keep), at_risk).values()).count("kept")
    total = list(quiz(compact(CONVERSATION, only_findings, keep)).values()).count("kept")
    print(f"keep {keep:5}: score {total} of 10. Free: {free}. Earned: {kept} of {len(at_risk)}")
</script>
<script type="text/x-python" data-part="solution">
def for_free(before, facts=FACTS, keep=KEEP):
    """Facts that the task and the newest messages answer without any summary."""
    cut = safe_cut(before, keep)                  # the first message that stays word for word
    alone = before[:1] + before[cut:]
    return [name for name, result in quiz(alone, facts).items() if result == "kept"]

for keep in (500, 1000, 1500):
    free = for_free(CONVERSATION, keep=keep)
    at_risk = [f for f in FACTS if f["id"] not in free]
    kept = list(quiz(compact(CONVERSATION, only_findings, keep), at_risk).values()).count("kept")
    total = list(quiz(compact(CONVERSATION, only_findings, keep)).values()).count("kept")
    print(f"keep {keep:5}: score {total} of 10. Free: {free}. Earned: {kept} of {len(at_risk)}")
</script>
<script type="text/x-python" data-part="check">
assert for_free(CONVERSATION) == ["next"], f"With 500 tokens kept, only 'next' is free. Yours: {for_free(CONVERSATION)}. Build the window without a summary: the task, before[:1], and the newest messages, before[cut:]."
assert for_free(CONVERSATION, QUIZ["spare"][:1]) == ["restart"], "The task also stays word for word, so what it says is free too. Start the window with before[:1]."
assert "by-hand" in for_free(CONVERSATION, keep=1500), "With 1,500 tokens kept, the decision about refund-match is in the newest messages. Use the cut that safe_cut returns for this keep."
assert for_free(CONVERSATION, keep=0) == [], "With nothing kept, nothing is free."
</script>
<div data-hint>It is the list that <code>compact</code> builds, without the summary block.</div>
<div data-hint><code>before[:1] + before[cut:]</code></div>
</py-cell>

The writer is the same in all three rows. The score goes up because less was summarised. Anyone who changes the prompt and `keep` in one step cannot tell which of the two helped.

### Compare question by question

State and Handover have the same score. Side by side you see that they fail on different facts, and that tells you what to change in the prompt.

<py-cell id="d2-paired" title="Exercise · who keeps what the other loses" uses="compaction,forget_quiz">
<script type="text/x-python" data-part="starter">
def only_kept_by(first, second):
    """Facts that the first result kept and the second did not."""
    return ____

state, handover = (quiz(compact(CONVERSATION, by_hand(name))) for name in ("state", "handover"))
print("only State keeps:   ", only_kept_by(state, handover))
print("only Handover keeps:", only_kept_by(handover, state))
print("neither keeps:      ", [name for name in state if "kept" not in (state[name], handover[name])])
</script>
<script type="text/x-python" data-part="solution">
def only_kept_by(first, second):
    """Facts that the first result kept and the second did not."""
    return [name for name in first if first[name] == "kept" and second[name] != "kept"]

state, handover = (quiz(compact(CONVERSATION, by_hand(name))) for name in ("state", "handover"))
print("only State keeps:   ", only_kept_by(state, handover))
print("only Handover keeps:", only_kept_by(handover, state))
print("neither keeps:      ", [name for name in state if "kept" not in (state[name], handover[name])])
</script>
<script type="text/x-python" data-part="check">
assert only_kept_by({"a": "kept", "b": "kept", "c": "lost"}, {"a": "kept", "b": "wrong", "c": "kept"}) == ["b"], "Only b is kept by the first and not by the second. A wrong answer in the second counts as not kept."
assert only_kept_by({"a": "lost"}, {"a": "wrong"}) == [], "The first must have kept it: first[name] == 'kept'."
assert only_kept_by(state, handover) == ["folder", "limit"], f"Only State keeps folder and limit. Yours: {only_kept_by(state, handover)}."
</script>
<div data-hint>Go through the names, with one condition on each result.</div>
</py-cell>

Each keeps two facts that the other loses, and no fact is lost by both. So 8 of 10 is not the ceiling at this length: a prompt that asks for rules *and* exact identifiers has a chance at ten. You cannot see that from two averages.

### How sure is 8 of 10?

Not very. If you see 8 of 10, the true rate can plausibly be anything from 49% to 94%. That is a 95% [[Wilson interval|wilson-interval]], from [Sample size and confidence](#/l/11-evals/sample-size-and-confidence). For 80 of 100 it is 71% to 87%. Even a perfect 10 of 10 goes down to 72%.

Ten questions about one conversation are also not ten independent tries. They share one summary. If that one was cut off, five questions fail together. So get more conversations before more questions: ten questions each about ten runs say more than a hundred about one. And let the same model write the summary several times.

The *must* facts are different. You do not estimate their rate, you demand all of them. One lost rule in 50 runs is a bug to fix, by copying, and not a 98%.

### A quiz is not the job

The quiz asks what the agent *knows*. You want to know what it *does*. The two can part in both directions. An agent may recite the rule and still break it. And it may forget a file name, search for it in two seconds and finish the job well.

The second test therefore continues the run. Take the conversation at the moment of a compaction and let the agent go on twice: once with the full list, once with the short one. Compare the outcomes, the steps, and repeated actions. A paper of August 2026, by Min and others, judges single compactions by continuing the run twice from the same state. It reports that repeated compression can lead to more blocked actions, repeated exploration and results that vary from run to run. It calls its results early evidence. We read only the abstract. <claim-tag kind="documented"></claim-tag>

| | Quiz | Continue the run |
|---|---|---|
| Finds | which fact is gone | whether it mattered |
| Cost | one summary, one short call | two whole runs, several times |
| Good for | every change of the prompt | before a release |
| Blind to | facts nobody asked about | why it failed |

### Which facts to plant, and where

- **By kind.** Rules, changed values, exact strings, files, decisions with their reason, dead ends, the next step. Prose keeps topics and drops exact strings.
- **By speaker.** The user, the agent, a tool. Ours shows why: copying the user's words repaired nothing that a log had said.
- **By place.** The start, the middle, just before the cut. A fact right before the cut is the easy case.
- **Not as a foreign body.** "The secret word is *pineapple*" in a log about payrolls stands out, and a model may keep it for that reason. A planted fact should look like its neighbours. Better still, ask about facts that were really there.

A [[needle in a haystack|needle-in-a-haystack]] test looks similar and asks something else. There the text is still in the window, and the question is whether the model finds it. Here the text is gone, and the question is whether somebody wrote it down.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The score is always high | The questions can be answered from the task, or from the newest messages | The control with only the task, and `for_free` |
| The score is low and the summary looks good | The pattern is too narrow for the model's own words | Read the *wrong* answers. Run the control with the full conversation |
| "Kept", and the agent still uses the old value | Both values are in the summary, and the pattern found the new one | Also test that the old value is not in the answer |
| Yesterday 9, today 7, nothing changed | The model writes a new summary each time | Several runs per conversation, before you compare |
| Good in the test, bad in long runs | Tested after one compaction only | Quiz after each compaction |
| Every new prompt is better on your five runs | You tuned the prompt on these runs | Keep some runs aside, and look at them once |

### Harder exercises

1. Two questions about one fact: "What is the limit of the disk?" and "May the disk grow to 100 GB?" The second needs the fact and a comparison. Write three pairs like that. Which kind finds more losses?
2. Extend `grade` with a `reject` list, so that an answer with both Thursday and Tuesday is not "kept". What should it be?
3. `keep_newest` loses old rules. Write a writer with the same limit of eight lines that keeps lines with "never", "at most" or "due" first. Which facts does it lose instead?
4. Our quiz asks all questions from the same window. With a real model, does the order matter? Plan an experiment that would show it.

### Interview questions

**How do you know that your compaction works?**
Three checks. Known facts from old messages come back when asked. The run continues to the same outcome as without compaction. And in production, repeated tool calls after a compaction do not go up. The first is cheap enough to run on every change.

**Your quiz says 9 of 10. Is that good?**
It depends on the tenth. If it is a rule of the user, it fails. If it is an identifier the agent can look up, fine. I also want to see the two controls, how many conversations it was, and how many of the nine were in the newest messages anyway.

**Why is a wrong answer worse than a missing one?**
The agent can react to a gap. A wrong value looks like knowledge, so it acts on it and no error appears.

**The summary keeps losing file paths. What do you do?**
Stop asking the summary for it. The program sees every edit, so it can keep the list and add it after each compaction. A prompt makes a fact more likely to survive. Code makes it certain.

**How would you turn this into a regression test?**
Stored conversations, questions with accepted answers and a must flag. On each change: compact, ask, grade. Fail on any lost must. For the rest compare with the last version question by question, over several runs.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Name the three verdicts of the quiz. Which one is the most dangerous, and why?

<div slot="answer">

Kept, lost and wrong. Wrong: the agent gives a different value without a doubt and acts on it. After "lost" it can ask or look it up.

</div>
</recall-q>
<recall-q id="r2">

Which two controls does a question have to pass before you use it?

<div slot="answer">

With the full conversation the answer must be right, or the question is bad. With only the task it must not be right, or the question can be answered without the summary and tests nothing.

</div>
</recall-q>
<recall-q id="r3">

Two summaries both keep 8 of 10 facts. How can one pass and the other fail?

<div slot="answer">

Some facts are marked as must-keep, for example a folder that may not be touched. The gate fails if one of them is not kept, whatever the total is. The repair is to copy such facts in code and not to summarise them.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="factory-evaluating-compression,anthropic-compaction-on-demand,anthropic-effective-context-engineering,min-trace-compression"></res-list>
