---
id: 0-start/training-vs-inference
title: Training against inference
build: Train a count model on a paragraph, freeze it into a file, load it and use it 1,000 times without changing a number. Then nudge a one-number model the way a neural network is trained.
minutes: 20
moving: false
checked: 2026-12-25
review_after: 2027-06-23
needs: ["count-table-language-model", "generate-loop"]
widget: training-vs-inference
sources:
  - Karpathy, [1hr Talk] Intro to Large Language Models | https://www.youtube.com/watch?v=zjkBMFhNj_g | 2023-11-22
  - Karpathy, Intro to LLMs (slides of the talk, PDF) | https://drive.google.com/file/d/1pxx_ZI7O-Nwl7ZLNk5hI3WzAsTLwvNU7/view?usp=share_link | 2023-11
  - Karpathy, The spelled-out intro to language modeling: building makemore | https://www.youtube.com/watch?v=PaCmpygFfXo | 2022-09-07
  - Anthropic, Models overview | https://platform.claude.com/docs/en/about-claude/models/overview | opened 2026-12-25
  - Anthropic, Working with the Messages API | https://platform.claude.com/docs/en/build-with-claude/working-with-messages | opened 2026-12-25
  - Anthropic, Model IDs and versioning | https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions | opened 2026-12-25
  - Anthropic, Transparency Hub, model report | https://www.anthropic.com/transparency | 2026-10-02
  - Anthropic Privacy Center, Is my data used for model training? (commercial products) | https://privacy.claude.com/en/articles/7996868-is-my-data-used-for-model-training | 2026-08-18
  - Anthropic Privacy Center, Is my data used for model training? (consumer products) | https://privacy.claude.com/en/articles/10023580-is-my-data-used-for-model-training | 2026-03-16
  - OpenAI, Data controls in the OpenAI platform | https://developers.openai.com/api/docs/guides/your-data | opened 2026-12-25
  - OpenAI Help Center, How your data is used to improve model performance | https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance | 2026-12-24
  - OpenAI, Enterprise privacy | https://openai.com/enterprise-privacy/ | opened 2026-12-25
  - OpenAI Help Center, Memory in ChatGPT | https://help.openai.com/en/articles/8590148-memory-faq | 2026-12-24
  - OpenAI, Models | https://developers.openai.com/api/docs/models | opened 2026-12-25
  - OpenAI, chat-latest model page | https://developers.openai.com/api/docs/models/chat-latest | opened 2026-12-25
  - Google, Gemini API models (version name patterns) | https://aistudio.google.com/docs/models | opened 2026-12-25
  - Google, Gemini API Additional Terms of Service | https://aistudio.google.com/docs/terms | 2026-03-23
  - Google, Gemini Apps Privacy Hub | https://support.google.com/gemini/answer/13594961?hl=en | 2026-12-14
  - Google DeepMind, Gemini 4 Carbon model card | https://deepmind.google/models/model-cards/gemini-4-carbon/ | 2026-11-10
  - Google DeepMind, Gemini 4 Argon model card | https://deepmind.google/models/model-cards/gemini-4-argon/ | opened 2026-12-25
  - Google, Gemini Carbon model page | https://aistudio.google.com/docs/models/gemini-4-carbon | opened 2026-12-25
  - DeepSeek-AI, DeepSeek-V3 Technical Report | https://arxiv.org/abs/2412.19437 | 2024-12-27
  - DeepSeek-AI, DeepSeek-V4: Towards Highly Efficient Million-Token Context Intelligence | https://arxiv.org/abs/2606.19348 | 2026
  - Meta, Llama 3.1 model card | https://github.com/meta-llama/llama-models/blob/main/models/llama3_1/MODEL_CARD.md | 2024-07-23
  - Ben Allal et al., SmolLM2: When Smol Goes Big | https://arxiv.org/abs/2502.02737 | 2025-02-04
  - Hugging Face TB, SmolLM2-135M model files | https://huggingface.co/HuggingFaceTB/SmolLM2-135M/tree/main | 2025-02-06
  - Hugging Face, safetensors README (file format) | https://github.com/huggingface/safetensors/blob/main/README.md | opened 2026-12-25
  - PyTorch, Saving and Loading Models | https://docs.pytorch.org/tutorials/beginner/saving_loading_models.html | 2025-06-26
  - Karpathy, nanochat README | https://github.com/karpathy/nanochat | 2026-07-03
---

"It learned from my chat." "The model was updated." "Its knowledge stops in June." "We fine-tuned it on our data." Four sentences that confuse people, and one idea sorts out all of them: **a model has two lives.** In the first, a program reads data and changes the model's numbers. That is [[training]]. In the second, the numbers are fixed and only used. That is [[inference]]. In this lesson you run both lives yourself, on a model small enough to see whole.

## Predict

<predict-q id="p-name" kind="choice">

You tell a chat model your name. It uses your name for the rest of that chat. The next day you open a **new** chat and ask "what is my name?". No memory feature is switched on. What happens?

- It knows: it learned your name yesterday
- It knows only if yesterday's chat was long enough to sink in
- <span data-correct>It does not know: nothing inside the model changed when you typed</span>
- It knows, but only on a paid plan

<div slot="reveal">

**It does not know.** While you chatted, your name sat in the text that was sent to the model with every message. The model read it there. The model itself is a large file of numbers, written months before you opened the app. Your typing changed none of them.

Reading text and being changed by it are different things. That difference is this lesson.

</div>
</predict-q>

## Play

The **Training** panel trains a model on your text. The **Inference** panel uses it. Everything is computed from what you type.

<two-lives id="tl"></two-lives>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 232" role="img" aria-label="Two arrows. Training: data becomes numbers, slow and rare. Inference: numbers plus a prompt become an answer, fast and on every request, and the numbers do not change.">
  <text x="12" y="28" font-size="21">training</text>
  <text x="112" y="28" font-size="16" class="soft">slow · rare</text>
  <text x="12" y="64" font-size="20">data</text>
  <path class="ink" d="M62 58 L112 58 M104 51 L114 58 L104 65"/>
  <text x="126" y="64" font-size="20">numbers</text>
  <path class="ink hl" d="M120 44 Q114 62 124 74 L206 74 Q216 60 208 44 Q164 38 120 44 Z"/>
  <text x="12" y="136" font-size="21">inference</text>
  <text x="112" y="136" font-size="16" class="soft">fast · every request</text>
  <text x="12" y="172" font-size="20">numbers + prompt</text>
  <path class="ink" d="M180 166 L214 166 M206 159 L216 166 L206 173"/>
  <text x="224" y="172" font-size="20">answer</text>
  <text x="12" y="212" font-size="17" class="soft">the numbers do not change</text>
</svg>
</figure>

Three things to try, in this order:

1. Press **Train**. The program reads the 22 words and fills a table: for each word, how often each other word came next. The line under the button says **numbers changed: 16**.
2. Press **Generate** a few times. The sentences vary (a repeat is possible), because each next word is picked by chance. Every time, the line under the answer says **numbers changed: 0**.
3. Switch on **Ask about something not in the text**. The prompt becomes `the fox`, and the model adds nothing. Type `the fox sat on the box.` at the end of the training text and press **Generate**. Still nothing: the model has not read your sentence. Press **Train**, then **Generate**.

The model learned about the fox only when it was trained again. Typing next to it did nothing.

The sketch says "slow" and "fast". This box cannot show that: on 22 words both take microseconds. The gap appears with real models, where a training run reads trillions of words over weeks and a request reads only the text you send.

## The idea

### Life one: training writes the numbers

The model in the box is a table of counts.

<catch-up id="count-table-language-model">

In this lesson: after reading `the cat sat on the mat. the cat ate the fish.`, the row for `the` is `{"cat": 2, "mat": 1, "fish": 1}`. The word `cat` followed `the` twice.

</catch-up>

**Training** is the program that fills it. It reads the text once and, for each word, adds 1 to one number: "after the word before, this word came next".

```
the cat sat on the mat. the cat ate the fish. the dog sat on the rug. the dog ate the bone.
```

<predict-q id="p-adds" kind="number" answer="21">

That text has 22 words. How many times does training add 1 to the table?

<div slot="reveal">

**21.** Every word except the first causes one addition. Some hit the same number twice (`sat` → `on`), so the table ends with 16 numbers that add up to 21.

Those 16 numbers are the whole model. A neural network's numbers are called [[weights]] or [[parameters|parameter]], and there are billions of them, but the idea holds: **the model is its numbers.**

</div>
</predict-q>

### Life two: inference reads them

**Inference** is using the finished table. To predict the word after `the`, look up one row and divide each count by the row's total:

```
the → cat 2 · dog 2 · mat 1 · fish 1 · rug 1 · bone 1        total 8
```

<predict-q id="p-prob" kind="number" answer="0.25" tolerance="0.001">

What probability does the model give to `cat` after `the`? Type a decimal, such as 0.5.

<div slot="reveal">

**0.25**, which is 2 out of 8. Nothing was written to the table to work that out. Inference reads numbers and does arithmetic, and the arithmetic stores nothing.

</div>
</predict-q>

To write a sentence, a loop asks for one word, adds it and asks again.

<catch-up id="generate-loop">

In this lesson: from `the`, the loop picks `cat` (probability 0.25), then looks up the row for `cat`, and so on. Each pick is one inference call.

</catch-up>

### The file in between

Between the two lives the numbers are saved to a file, and nothing changes them again. The model is **frozen**. You will make that file in step 1.

<figure class="hand-note">
<svg viewBox="0 0 440 178" role="img" aria-label="A timeline. Training data ends at the knowledge cutoff. The model is released later and used later still. The model has seen nothing written after the cutoff.">
  <path class="ink" d="M16 84 L424 84 M416 77 L426 84 L416 91"/>
  <text x="18" y="68" font-size="18" class="soft">text it was trained on</text>
  <path class="ink hl" d="M196 62 L196 106"/>
  <text x="128" y="40" font-size="21">knowledge cutoff</text>
  <path class="ink hl" d="M126 48 Q196 56 284 47"/>
  <path class="ink" d="M290 76 L290 92"/>
  <text x="262" y="116" font-size="18">release</text>
  <path class="ink" d="M388 76 L388 92"/>
  <text x="352" y="116" font-size="18">you, today</text>
  <path class="ink" d="M200 130 L200 142 L420 142 L420 130"/>
  <text x="164" y="166" font-size="18">it has seen nothing from here on</text>
</svg>
</figure>

A frozen model knows only what was in its training text. The date where that text ends is its [[knowledge cutoff|knowledge-cutoff]]. In the Play box, your fox sentence came after the cutoff.

<predict-q id="p-cutoff" kind="choice">

A model's training text ends in June. You use it the following March and ask about a library version that came out in December. What is most likely?

- It knows the December version, because models are refreshed every night
- <span data-correct>It does not know it, and may describe an older version as the newest</span>
- It knows the version only if many users have asked about it

<div slot="reveal">

**It does not know it.** For the model, the world stops at the cutoff. It cannot notice that time has passed, so "the newest version" means the newest one in its training text. Waiting fixes nothing. Put the new facts into the text you send, as later modules do with search and retrieval.

</div>
</predict-q>

### Your chat is context, not training

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 190" role="img" aria-label="A common mistake, crossed out: it learned from my chat. The right version: your chat sits in the context, and the weights did not change.">
  <text x="12" y="36" font-size="21">"it learned from my chat"</text>
  <path class="ink no" d="M6 31 L246 24"/>
  <text x="256" y="36" font-size="17" class="soft">no</text>
  <path class="ink" d="M40 52 L40 80 M33 72 L40 82 L47 72"/>
  <text x="12" y="112" font-size="21">your chat sits in the context.</text>
  <text x="12" y="142" font-size="21">the weights did not change.</text>
  <path class="ink hl" d="M10 152 Q120 160 262 151"/>
</svg>
</figure>

Then why did the model use your name a second after you typed it? Because a chat app sends the **whole conversation so far** with every request. That text is the [[context|context-window]], and a real model reads all of it on each call. Paste a document and ask five questions, and the document is sent five times.

So reading can look like learning. But a new chat starts with an empty context, and what you said yesterday was never in the weights.

### Neural models are nudged, not counted

Counting is the simplest kind of training. A neural network's numbers are not counts, and nobody knows a direct way to work out what each should be. So the model guesses, and the program measures how wrong the guess was and moves the numbers a little in the direction that would have been less wrong. It repeats that millions of times.

Here is the smallest such model. It has one number, `w`, and predicts `y = w × x`. The data follows a rule it has not been told: `y = 3 × x`. Press play. The player stops twice to ask you something.

<step-size id="ts-step" value="0.1"></step-size>

<flow-player flow="training-step" input-from="#ts-step" title="One training step at a time, then one inference call"></flow-player>

That loop is all that "training a neural network" means: **nudge the numbers, again and again, so that predictions get less wrong.** Inference is the part labelled Inference, alone: input in, prediction out, and nothing flows back.

## Code along

Three steps. Fill the gaps marked `____` and press **Run**. A check tells you what it saw. **Hint** helps when you are stuck.

The count model is supplied. `train(text)` returns a model, which is plain data: `{"context": 1, "table": {...}}`. The cells also call `next_probs` (the probabilities of the next word) and `generate` (the loop, with a seed that fixes the dice).

### Step 1: both lives, with a file in between

First an instrument: a function that says how many numbers differ between two models. The rest of the cell uses it. It trains a model, saves it to a file, deletes it, loads it back from the file alone, and runs it 1,000 times.

<py-cell id="s1-changes" title="Step 1 · train, freeze, use 1,000 times" uses="countlm">
<script type="text/x-python" data-part="starter">
import copy, json, os, tempfile

TEXT = ("the cat sat on the mat. the cat ate the fish. "
        "the dog sat on the rug. the dog ate the bone.")

def count_changes(old, new):
    """How many numbers in the new model differ from the old model?"""
    changed = 0
    for context, row in new["table"].items():
        old_row = old["table"].get(context, {})     # a context the old model never saw: empty row
        for word, count in row.items():
            if ____:                                # this number is not what it was. A new word had no old number: treat it as 0
                changed += 1
    return changed

# Training: read the text, fill the table.
empty = {"context": 1, "table": {}}                 # a model that has read nothing
model = train(TEXT)
for context, row in model["table"].items():
    print(f"{context:>5} -> {row}")
print("numbers changed by training:", count_changes(empty, model))

# Freeze: write the numbers to a file, delete the model, load it back from the file alone.
path = os.path.join(tempfile.gettempdir(), "model.json")
with open(path, "w") as f:
    json.dump(model, f)
del model
with open(path) as f:
    loaded = json.load(f)
print("model file:", os.path.getsize(path), "bytes")

# Inference: use the loaded model 1,000 times, with different dice each time.
frozen = copy.deepcopy(loaded)                      # a snapshot, to compare with afterwards
outputs = [generate(loaded, ["the"], 6, seed=seed) for seed in range(1000)]
changed = ____                                      # your instrument: how many numbers differ between frozen and loaded?
print("calls:", len(outputs), "  different answers:", len({tuple(o) for o in outputs}))
print("numbers changed by 1,000 calls:", changed)
</script>
<script type="text/x-python" data-part="solution">
import copy, json, os, tempfile

TEXT = ("the cat sat on the mat. the cat ate the fish. "
        "the dog sat on the rug. the dog ate the bone.")

def count_changes(old, new):
    """How many numbers in the new model differ from the old model?"""
    changed = 0
    for context, row in new["table"].items():
        old_row = old["table"].get(context, {})     # a context the old model never saw: empty row
        for word, count in row.items():
            if old_row.get(word, 0) != count:       # this number is not what it was in the old model
                changed += 1
    return changed

# Training: read the text, fill the table.
empty = {"context": 1, "table": {}}                 # a model that has read nothing
model = train(TEXT)
for context, row in model["table"].items():
    print(f"{context:>5} -> {row}")
print("numbers changed by training:", count_changes(empty, model))

# Freeze: write the numbers to a file, delete the model, load it back from the file alone.
path = os.path.join(tempfile.gettempdir(), "model.json")
with open(path, "w") as f:
    json.dump(model, f)
del model
with open(path) as f:
    loaded = json.load(f)
print("model file:", os.path.getsize(path), "bytes")

# Inference: use the loaded model 1,000 times, with different dice each time.
frozen = copy.deepcopy(loaded)                      # a snapshot, to compare with afterwards
outputs = [generate(loaded, ["the"], 6, seed=seed) for seed in range(1000)]
changed = count_changes(frozen, loaded)             # your instrument: how many numbers differ between frozen and loaded?
print("calls:", len(outputs), "  different answers:", len({tuple(o) for o in outputs}))
print("numbers changed by 1,000 calls:", changed)
</script>
<script type="text/x-python" data-part="check">
def _m(table):
    return {"context": 1, "table": table}
_new = count_changes(_m({}), _m({"a": {"b": 1, "c": 2}}))
assert _new == 2, f"The old model is empty and the new one has 2 numbers, so 2 numbers changed. You returned {_new!r}. Compare the old count, old_row.get(word, 0), with count."
_same = count_changes(_m({"a": {"b": 1}}), _m({"a": {"b": 1}}))
assert _same == 0, f"Two identical models differ in 0 numbers. You returned {_same!r}. Count a number only when the old count and the new count are different."
_grew = count_changes(_m({"a": {"b": 1}}), _m({"a": {"b": 2}}))
assert _grew == 1, f"The count for a -> b went from 1 to 2, so 1 number changed. You returned {_grew!r}. Checking only whether the word is new misses a count that grew. Compare the two counts with !=."
assert count_changes(empty, loaded) == 16, f"Training on TEXT should change 16 numbers. You got {count_changes(empty, loaded)!r}."
assert loaded == train(TEXT) and os.path.getsize(path) == 267, "The model loaded from the file should be the trained model, in a file of 267 bytes. Press Reset and fill only the two ____ gaps."
assert not isinstance(changed, bool) and changed != 16, f"changed is {changed!r}. Compare the snapshot taken before the 1,000 calls with the model after them: count_changes(frozen, loaded). Comparing with empty counts what training did."
assert changed != 1000, "changed is 1,000, which is the number of calls. The question is how many numbers in the model changed: count_changes(frozen, loaded)."
assert isinstance(changed, int), f"changed should be a whole number from count_changes(frozen, loaded). You have {changed!r}."
assert changed == 0, f"Inference must not change the model, but {changed} numbers differ. Use count_changes(frozen, loaded), and do not write to loaded."
</script>
<div data-hint>First gap: the old count of this word is <code>old_row.get(word, 0)</code>. The 0 is what you get when the old model never saw the word. <code>old_row[word]</code> would raise <code>KeyError</code> for a new word.</div>
<div data-hint>First gap: the number changed if the old count is not equal to the new one: <code>old_row.get(word, 0) != count</code>.</div>
<div data-hint>Second gap: call the function you just wrote, <code>count_changes(frozen, loaded)</code>.</div>
</py-cell>

Read the output from the top. Training wrote 16 numbers into an empty model. The file is 267 bytes, and that file **is** the model: `loaded` was built from it alone, without the training text or the training program. A real model's "weights", or [[checkpoint]], is a file like this, only larger: megabytes to hundreds of gigabytes.

Then inference: 1,000 calls, 166 different answers, **0 numbers changed**. The variety comes from the dice, not from learning. Training is one big bill, and inference is a tiny bill paid again on every request. Go deeper measures both.

### Step 2: chatting is not training

After the model was frozen, something new happens: `the fox sat on the box.` Try to teach the model twice: by telling it in the prompt, then by training again.

<py-cell id="s2-teach" title="Step 2 · tell it, then retrain it" needs="s1-changes" uses="countlm">
<script type="text/x-python" data-part="starter">
import copy

NEWS = "the fox sat on the box."              # written after the model was frozen
before = copy.deepcopy(loaded)

print("ask the frozen model about the fox:", next_probs(loaded, ["fox"]))

# Try 1: tell it in the prompt, then ask.
prompt = ["the", "fox", "sat", "on", "the", "box", "the", "fox"]
reply = generate(loaded, prompt, 4, seed=0)
print("words it added after being told:   ", reply[len(prompt):])
print("numbers changed by telling it:     ", count_changes(before, loaded))

# Try 2: train a new model on the old text and the news together.
new_model = ____
print("ask the retrained model:           ", next_probs(new_model, ["fox"]))
print("numbers changed by retraining:     ", count_changes(loaded, new_model))
print("the old model, asked again:        ", next_probs(loaded, ["fox"]))
</script>
<script type="text/x-python" data-part="solution">
import copy

NEWS = "the fox sat on the box."              # written after the model was frozen
before = copy.deepcopy(loaded)

print("ask the frozen model about the fox:", next_probs(loaded, ["fox"]))

# Try 1: tell it in the prompt, then ask.
prompt = ["the", "fox", "sat", "on", "the", "box", "the", "fox"]
reply = generate(loaded, prompt, 4, seed=0)
print("words it added after being told:   ", reply[len(prompt):])
print("numbers changed by telling it:     ", count_changes(before, loaded))

# Try 2: train a new model on the old text and the news together.
new_model = train(TEXT + " " + NEWS)
print("ask the retrained model:           ", next_probs(new_model, ["fox"]))
print("numbers changed by retraining:     ", count_changes(loaded, new_model))
print("the old model, asked again:        ", next_probs(loaded, ["fox"]))
</script>
<script type="text/x-python" data-part="check">
assert isinstance(new_model, dict) and "table" in new_model, f"new_model should be a trained model, the result of train(...). You have {type(new_model).__name__}."
assert new_model is not loaded and next_probs(loaded, ["fox"]) == {}, "The old model must stay as it was. Train a new one with train(...). Do not write into loaded."
_the = new_model["table"].get("the", {})
assert "cat" in _the, "The new model has never heard of the cat. You trained on NEWS alone, so everything in TEXT is gone. Retraining needs the old text and the news: train(TEXT + \" \" + NEWS)."
assert "bone.the" not in _the, "TEXT + NEWS glued 'bone.' and 'the' into one word, 'bone.the'. Put a space between them: train(TEXT + \" \" + NEWS)."
assert next_probs(new_model, ["fox"]) == {"sat": 1.0}, f"After retraining, the word after 'fox' should be 'sat' with probability 1.0. You got {next_probs(new_model, ['fox'])!r}. Train on TEXT + \" \" + NEWS."
assert count_changes(loaded, new_model) == 6, f"Retraining with the news should change 6 numbers. You got {count_changes(loaded, new_model)}. Train on exactly TEXT + \" \" + NEWS."
</script>
<div data-hint>Training is still the same function: <code>train(some_text)</code>.</div>
<div data-hint>The new model must know the old facts and the new one, so the text is <code>TEXT + " " + NEWS</code>. Mind the space.</div>
</py-cell>

Telling it changed 0 numbers and added nothing: there is still no row for `fox`. Retraining changed 6 numbers and made a **new** model. The old one is untouched.

A real model differs in two ways. It reads its whole context, not just the last word, so it would have used the fox sentence while it was in the prompt. That is still reading: only training changes what a model knows when the prompt is empty. And a neural model has no empty rows. Asked about something its training never covered, it answers anyway, fluently, and may be wrong.

### Step 3: the neural version, with one number

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 214" role="img" aria-label="The nudge rule. Prediction too high: move w down. Prediction too low: move w up. A bigger miss gets a bigger nudge.">
  <text x="12" y="30" font-size="20">prediction too high</text>
  <path class="ink" d="M206 24 L236 24 M228 17 L238 24 L228 31"/>
  <text x="246" y="30" font-size="20">w ↓</text>
  <text x="12" y="70" font-size="20">prediction too low</text>
  <path class="ink" d="M206 64 L236 64 M228 57 L238 64 L228 71"/>
  <text x="246" y="70" font-size="20">w ↑</text>
  <text x="12" y="120" font-size="20">bigger miss, bigger nudge</text>
  <path class="ink hl" d="M10 130 Q110 138 232 129"/>
  <text x="12" y="172" font-size="18" class="soft">w = w − step × error × x</text>
  <text x="12" y="200" font-size="17" class="soft">then do it again</text>
</svg>
</figure>

Now write the training step you just watched. The **error** is the prediction minus the right answer, so positive means too high. The new `w` is the old `w` **minus** `step_size * error * x`. (Go deeper shows where the `* x` comes from.)

<py-cell id="s3-nudge" title="Step 3 · train_step" trace>
<script type="text/x-python" data-part="starter">
data = [(1, 3), (2, 6), (3, 9)]           # pairs of x and the right answer y. The hidden rule: y = 3 * x

def train_step(w, x, y, step_size):
    prediction = w * x
    error = ____                          # prediction minus the right answer
    return ____                           # the new w: the old w minus step_size * error * x

def average_error(w):
    return sum(abs(w * x - y) for x, y in data) / len(data)

w = 0.0                                   # before training the model knows nothing
print(f"start    w = {w:.4f}   average error = {average_error(w):.4f}")
for pass_number in range(1, 4):           # three passes over the data
    for x, y in data:
        w = train_step(w, x, y, step_size=0.1)
    print(f"pass {pass_number}   w = {w:.4f}   average error = {average_error(w):.4f}")

print("inference, x = 10:", round(w * 10, 2))
</script>
<script type="text/x-python" data-part="solution">
data = [(1, 3), (2, 6), (3, 9)]           # pairs of x and the right answer y. The hidden rule: y = 3 * x

def train_step(w, x, y, step_size):
    prediction = w * x
    error = prediction - y                # prediction minus the right answer
    return w - step_size * error * x      # the new w: the old w minus step_size * error * x

def average_error(w):
    return sum(abs(w * x - y) for x, y in data) / len(data)

w = 0.0                                   # before training the model knows nothing
print(f"start    w = {w:.4f}   average error = {average_error(w):.4f}")
for pass_number in range(1, 4):           # three passes over the data
    for x, y in data:
        w = train_step(w, x, y, step_size=0.1)
    print(f"pass {pass_number}   w = {w:.4f}   average error = {average_error(w):.4f}")

print("inference, x = 10:", round(w * 10, 2))
</script>
<script type="text/x-python" data-part="check">
_got = train_step(0.0, 2, 6, 0.1)
assert isinstance(_got, (int, float)), f"train_step should return the new w, a number. It returned {_got!r}."
assert abs(train_step(1.0, 2, 10, 0.1) - -1.6) > 1e-9, "train_step(1.0, 2, 10, 0.1) returned -1.6. That is the adjustment on its own. Return the new w: the old w minus the adjustment, w - step_size * error * x."
assert abs(_got - 0.0) > 1e-12, "train_step(0.0, 2, 6, 0.1) returned 0.0: w did not move. The prediction is 0 and the right answer is 6, so w has to go up."
assert abs(_got - -1.2) > 1e-9, "train_step(0.0, 2, 6, 0.1) returned -1.2. w moved the wrong way: the prediction (0) was too low, so w must go up. Use error = prediction - y, and SUBTRACT step_size * error * x from w."
assert abs(_got - 0.6) > 1e-9, "train_step(0.0, 2, 6, 0.1) returned 0.6. You moved w by step_size * error and left out x. The rule is w - step_size * error * x, which gives 1.2 here."
assert abs(_got - 1.2) < 1e-9 and abs(train_step(1.0, 2, 10, 0.1) - 2.6) < 1e-9, f"train_step(0.0, 2, 6, 0.1) should be 1.2: the prediction is 0, the error is 0 - 6 = -6, and w becomes 0 - 0.1 * -6 * 2 = 1.2. You returned {_got!r}."
assert abs(train_step(3.0, 5, 15, 0.1) - 3.0) < 1e-9, f"When the prediction is exactly right, the error is 0 and w must not move. train_step(3.0, 5, 15, 0.1) returned {train_step(3.0, 5, 15, 0.1)!r}."
assert abs(w - 3) < 0.01, f"After three passes w should be very close to 3. Yours is {w!r}."
</script>
<div data-hint>The error is how far the prediction is above the right answer: <code>prediction - y</code>.</div>
<div data-hint>Move against the error: <code>w - step_size * error * x</code>.</div>
</py-cell>

The average error goes `6.0000`, `0.3240`, `0.0175`, `0.0009`. Nobody told the model the rule. It was told nine times how wrong it was, and `w` crept to 2.9995. **Step through** shows each nudge.

The last line is inference: `w` is used on an input it never saw, and not changed. It prints 30.0 after rounding. The exact value is 29.9953, because a trained model is an approximation.

## Break it

<break-it id="b1">

**Experiment 1: a step that is too big.** The step size was 0.1. Impatient people make it bigger, to learn faster. Here it is 0.5.

<predict-q id="b1-p" kind="choice">

What happens to the average error over eight passes?

- It reaches zero sooner
- It goes down at the same speed as before
- <span data-correct>It gets bigger on every pass</span>
- It stays at 6.0, because w cannot move that far

</predict-q>

<py-cell id="b1-cell" needs="s3-nudge">
<script type="text/x-python" data-part="starter">
# data, train_step and average_error come from step 3.
step_size = 0.5           # was 0.1
w = 0.0
print(f"start    w = {w:10.2f}   average error = {average_error(w):10.2f}")
for pass_number in range(1, 9):
    for x, y in data:
        w = train_step(w, x, y, step_size)
    print(f"pass {pass_number}   w = {w:10.2f}   average error = {average_error(w):10.2f}")
</script>
</py-cell>

<div slot="why">

The error goes 6.00, 10.50, 18.38, 32.16 and reaches 527.78 after eight passes: 1.75 times worse on every pass.

Every nudge still pointed the right way. Its size was wrong: `w` jumps past 3 and lands further away on the other side, so the next error is bigger and the next jump bigger still. It is a control loop with too much gain.

In real training this setting is called the [[learning rate|learning-rate]]. The limit depends on the data: here 0.3 still works and 0.45 does not. Go deeper shows why.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: keep training on new text.** Go on counting from a second paragraph, about servers, with no cat in it. This is [[fine-tuning]] in miniature: training that continues, on new data, from numbers that already exist.

<predict-q id="b2-p" kind="choice">

Before, the model gave `cat` a probability of 0.25 after `the`. What is it after the extra training?

- Still 0.25, because no number about cats was touched
- <span data-correct>Lower, although the count for cat did not change</span>
- Zero: the new training replaces the old

</predict-q>

<py-cell id="b2-cell" needs="s1-changes" uses="countlm">
<script type="text/x-python" data-part="starter">
import copy

MORE = "the server ate the memory. the server sat on the rack. the server ate the disk. "

def continue_training(model, text):             # keep the old numbers, go on counting from new text
    for context, row in train(text)["table"].items():
        old_row = model["table"].setdefault(context, {})
        for word, count in row.items():
            old_row[word] = old_row.get(word, 0) + count
    return model

model = train(TEXT)
snapshot = copy.deepcopy(model)
print("before:", {w: round(p, 3) for w, p in next_probs(model, ["the"]).items()})

tuned = continue_training(model, MORE)          # second run: MORE * 20
print("after: ", {w: round(p, 3) for w, p in next_probs(tuned, ["the"]).items()})
print("numbers changed:", count_changes(snapshot, tuned))
print("count for the -> cat, before and after:", snapshot["table"]["the"]["cat"], tuned["table"]["the"]["cat"])
</script>
</py-cell>

<div slot="why">

`cat` fell from 0.25 to 0.143, and its count is still 2. What changed is the row's total: `the` was followed by 8 words before and by 14 now. A model's numbers are shared, so training on servers moved its behaviour on cats.

Change `MORE` to `MORE * 20` in the `continue_training` line and run again. `cat` drops to 0.016. The old behaviour is almost gone, and nobody deleted it.

That is the trade in every fine-tune: you get new behaviour, and old behaviour shifts in ways you did not ask for. So a fine-tuned model must be tested again on what it used to do well.

</div>
</break-it>

## In real models

Real models differ from yours in size, not in shape. There is a training program, a file of numbers, and an inference program that reads the file. What lasts:

**The two lives are run by different systems.** Training is a batch job: hundreds or thousands of [[GPUs|gpu]] (the chips that do this arithmetic), for weeks or months, run rarely. Inference is an online service: one request at a time, a person waiting, all day. They have different hardware plans, different failure modes and usually different teams.

**The cost has a different shape.** Training is paid once per model and grows with the amount of text read. Inference is paid on every request and grows with usage. Go deeper measures both shapes on your count model.

**Three comparisons, and where each one stops.**

| It is like… | What fits | Where it stops |
|---|---|---|
| Compiling, then running a binary | A slow build makes a file. The file is shipped and run many times. Running it does not change it. | A compiler is exact: the binary does what the source says. A trained model is an approximation of its data, as `29.9953` showed. And there is no source line to patch. |
| Building a search index, then querying it | Built in a batch from documents. Queries are fast. It is out of date until the next build, which is a knowledge cutoff. | An index stores the documents and can take one new document. A model does not store its text, and one fact cannot be added, removed or corrected in place. |
| A batch ETL job, then an online API | One side is planned for throughput, the other for latency. | Rerunning ETL is routine and gives the same tables. Retraining costs millions of GPU hours and gives a different model, with behaviour that has shifted in places nobody chose, as in Break it 2. Retraining is not a redeploy. |

**What "the model does not learn from your conversation" means, exactly.** Four separate statements, often mixed up:

1. *During a request, the weights are read and not written.* This is true for every user at once. Nothing you type changes the model that other people get.
2. *Inside one conversation, the model can use what you said,* because the app sends the conversation again with each request. It is in the context. Anthropic's docs: "By default, the Messages API is stateless, so you send the full conversation history with each request."
3. *Across conversations, nothing carries over,* unless the product stores text about you and puts it into later prompts. Such features are usually called memory. They work by adding text to the context. They do not change the weights.
4. *Separately, the provider may keep your conversations and use them as training data for a future model.* That is a new training run, months later, which produces a new file with a new name. Whether it is allowed is a matter of contract and settings, and it differs by vendor and by product. The box below has today's rules.

So "it learned from my chat" is wrong today in senses 1 to 3, and may or may not become true, for a later model, in sense 4.

**"The model was updated" means a different file.** A **pinned** model ID in an API points at one fixed file of weights. When a vendor improves a model, it trains or fine-tunes, saves a new file and gives it a new ID. Some names are not pinned. They are aliases that the vendor moves to a newer file, such as OpenAI's `chat-latest` and Google's `gemini-flash-latest`. With an alias, the weights can change under a name that stays the same.

If behaviour changes under a pinned ID, look first at what is around the weights. On your side: the prompt, the settings, the application. On the vendor's side: the serving software around the model, which can change while the ID stays the same.

**"Fine-tuned on our data" means more training,** started from an existing file and run on your examples, as in Break it 2. It makes a new file that only you use. It is a training job, with a training job's costs. It is not the same as putting your documents into the prompt.

<right-now checked="2026-12-25">

**Knowledge cutoffs of current models**, from each vendor's own page. <claim-tag kind="documented"></claim-tag> Today is 25 December 2026. The newest of these models is missing about two months, and the oldest nine.

| Model | Cutoff the vendor states |
|---|---|
| Claude Opus 5.6, Claude Sonnet 5.6 | Oct 2026 |
| Claude Fable 5.2, Claude Haiku 5.5 | Jun 2026 |
| GPT-6.2 Sol, GPT-6.1 Terra | Jun 1, 2026 |
| GPT-6.3 Astra, GPT-6 Luna | May 18, 2026 |
| Gemini 4 Carbon | March 2026 |

- Anthropic lists two dates per model. The "reliable knowledge cutoff" is "the date through which the model’s knowledge is most extensive and reliable". The "training data cutoff" is "the broader range of data used". For the four current models the two are the same month.
- Google's API page for Gemini Carbon lists no cutoff. The date is in the model card: "The knowledge cutoff for Gemini 4 Carbon is March 2026, though in some domains the model’s knowledge may be less up to date."
- A model is released months after its cutoff. Anthropic's Transparency Hub gives Claude Sonnet 5 a cutoff of January 2026 and a release date of June 2026. Meta's Llama 3.1 card: data cutoff December 2023, released July 23, 2024.

**A pinned model ID is a frozen file. An alias is not.** <claim-tag kind="documented"></claim-tag>

- Anthropic: "Anthropic does not update the weights or configuration of an existing model ID. When an updated version is available, it ships under a new model ID." The same page says this "covers model IDs, not the convenience aliases that the Claude API accepts for some earlier models". It also says that under one ID "the serving infrastructure around the model can change" (the request router, safety classifiers, sampling logic), and calls that "the most likely cause" of a change you did not expect.
- OpenAI: "`chat-latest` points to the latest Instant model currently used in ChatGPT. The underlying model snapshot will be regularly updated."
- Google: a `latest` alias such as `gemini-flash-latest` "will get hot-swapped with every new release of a specific model variation". Google gives two weeks' notice by email.

**Memory is stored text.** OpenAI's page on ChatGPT's memory describes two forms: a summary of relevant context that is kept up to date, and saved memories, which are details "that ChatGPT saves as useful context", kept "separately from chat history". You can read and delete them. <claim-tag kind="documented"></claim-tag> That a memory feature leaves the weights alone is our conclusion: the memories are text that you can read, edit and delete, memory works by giving that text to the model, and nothing on the page describes changing weights for one user. No vendor page we opened says it in those words. <claim-tag kind="inferred"></claim-tag> The same page says that for personal accounts OpenAI "may use chats and remembered information to improve models" when the setting "Improve the model for everyone" is on. That is sense 4 above: a future model, not this one.

**May your data be used to train future models?** Each vendor's own words. The API and the consumer app have different rules at all three.

| | API or business product | Consumer app |
|---|---|---|
| **Anthropic** | "By default, we will not use your inputs or outputs from our commercial products (e.g. Claude for Work, Anthropic API, Claude Gov, etc.) to train our models." Feedback you send, or an explicit opt-in, is the exception. | Claude Free, Pro and Max: "We will use your chats and coding sessions (including to improve our models) if: You choose to allow us to use your chats and coding sessions to improve Claude". The page lists two more cases: a conversation flagged for safety review, and opting in another way. Incognito chats are not used. |
| **OpenAI** | "As of March 1, 2023, data sent to the OpenAI API is not used to train or improve OpenAI models (unless you explicitly opt in to share data with us)." OpenAI's help page adds one exception: "For a limited subset of API customers who do not have modified retention enabled and are not managed by our sales team, we may use API content to train safety classifiers and conduct safety evaluations". It says this "is separate from foundation model training and does not require an opt-in to model training." | ChatGPT Free, Plus and Pro: "we may use your content to train our models." The setting "Improve the model for everyone" turns that off. Temporary chats are not used "while they remain temporary". A temporary chat that you save becomes a regular chat and follows your settings. |
| **Google** | Gemini API, paid: "Google doesn't use your prompts (including associated system instructions, cached content, and files such as images, videos, or documents) or responses to improve our products". Gemini API, **unpaid** quota, and AI Studio on an account with no active Cloud Billing: Google "uses the content you submit to the Services and any generated responses to provide, improve, and develop Google products and services and machine learning technologies", and adds: "Do not submit sensitive, confidential, or personal information to the Unpaid Services." AI Studio is not always unpaid. The terms call it "a 'Paid Service' even when it is offered free of charge", as long as the account "has access to a Cloud Project with an associated and active Cloud Billing account or is a Workspace enterprise account." In the European Economic Area, Switzerland and the United Kingdom, the paid rules apply to unpaid use too. | Gemini Apps: a setting in Gemini History. On: "Google uses the content of your chats to train generative AI models." Off: "Your future chats won’t be used to train generative AI models, unless you provide feedback." Temporary chats are not used. |

All rows: <claim-tag kind="documented"></claim-tag>, on the pages linked below, as they read today. They have more exceptions (feedback buttons, safety review, logs kept for a limited time) that are not all listed here. Read the page for the exact product and plan before you send anything that matters.

**How big is a training run?** Among the models here, only the open ones publish this. A GPU hour is one [[GPU]] working for one hour.

| Model | Text read in training | Hardware and time |
|---|---|---|
| DeepSeek-V3 (2024) | 14.8 trillion tokens | 2,048 GPUs. Pre-training "completed in less than two months". 2.788 million GPU hours in total, which the paper prices at "$5.576M" at an assumed $2 per GPU hour. |
| Llama 3.1 (2024) | about 15 trillion tokens | 39.3 million GPU hours for the three sizes together, 30.84 million of them for the largest. |
| SmolLM2, 1.7 billion parameters (2025) | about 11 trillion tokens | 256 GPUs. "around $250,000 USD of GPU compute". |
| DeepSeek-V4 (2026) | 32 and 33 trillion tokens for its two sizes | The paper gives no GPU hours that we could find. |

A [[token]] is the unit of text a model reads, roughly a word or part of one. All four rows: <claim-tag kind="documented"></claim-tag>. For Claude, GPT and Gemini, the amount of training text, the GPU hours and the cost are not published. <claim-tag kind="not-public"></claim-tag> What they do publish is in words. Anthropic's Transparency Hub: Claude Sonnet 5.5 "was pretrained on large, diverse datasets". Google's model card for Gemini 4 Argon, on which Carbon is based: it "was trained using Google’s Tensor Processing Units (TPUs)", with no count and no duration.

Sources: [Anthropic models overview](https://platform.claude.com/docs/en/about-claude/models/overview) · [Anthropic model IDs and versioning](https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions) · [Anthropic Transparency Hub](https://www.anthropic.com/transparency) · [Anthropic: commercial data use](https://privacy.claude.com/en/articles/7996868-is-my-data-used-for-model-training) · [Anthropic: consumer data use](https://privacy.claude.com/en/articles/10023580-is-my-data-used-for-model-training) · [OpenAI models](https://developers.openai.com/api/docs/models) · [OpenAI: chat-latest](https://developers.openai.com/api/docs/models/chat-latest) · [OpenAI: data controls in the platform](https://developers.openai.com/api/docs/guides/your-data) · [OpenAI: how your data is used](https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance) · [OpenAI: memory in ChatGPT](https://help.openai.com/en/articles/8590148-memory-faq) · [Gemini API terms](https://aistudio.google.com/docs/terms) · [Gemini API models](https://aistudio.google.com/docs/models) · [Gemini Apps Privacy Hub](https://support.google.com/gemini/answer/13594961?hl=en) · [Gemini 4 Carbon model card](https://deepmind.google/models/model-cards/gemini-4-carbon/) · [Gemini 4 Argon model card](https://deepmind.google/models/model-cards/gemini-4-argon/) · [DeepSeek-V3 report](https://arxiv.org/abs/2412.19437) · [DeepSeek-V4 paper](https://arxiv.org/abs/2606.19348) · [Llama 3.1 model card](https://github.com/meta-llama/llama-models/blob/main/models/llama3_1/MODEL_CARD.md) · [SmolLM2 paper](https://arxiv.org/abs/2502.02737)

</right-now>

**What to do with this as an engineer**

1. Treat a pinned model ID as a dependency. A new ID is new weights, so run your tests on it before you switch. Do not use a moving alias in production.
2. Anything newer than the cutoff, and anything private to your company, has to be in the prompt. The model cannot know it any other way. Modules 9 and 10 do this with retrieval and tools.
3. If dates matter to your task, put today's date in the prompt. A frozen model cannot know what day it is.
4. Never promise users that the assistant "learns from them". It does only if you build storage that puts their history back into the prompt.
5. Before you send data, read the data-use terms for the exact product and plan. The API and the consumer app differ, and so can the paid and the free tier.
6. Before you fine-tune, count the cost of owning a training job: data, tests, and training again when the base model is replaced.

There is no "In the wild" card for this lesson. We did not find a company's own account, with numbers, that is about this split and nothing else. The cards on fine-tuning come with module 6.

## Go deeper

### The words of a training loop

You wrote a training loop in step 3. These are the names people use for its parts.

| Word | In your loop | Meaning |
|---|---|---|
| Example | one `(x, y)` pair | One piece of training data: an input and the right answer for it. For a language model, some text and the token that really came next. |
| Step | one call of `train_step` | One update of the weights. |
| [[Batch]] | not used yet | Several examples handled together in one step. Their adjustments are averaged and applied once. |
| [[Epoch]] | one `pass_number` | One full pass over the training data. |
| [[Loss]] | `average_error`, nearly | The single number that says how wrong the model is. Training exists to push it down. |
| [[Learning rate]] | `step_size` | How far each step moves the weights. |

Your loop used a batch of one: every example moved `w` straight away. Real training uses batches because a GPU can work on many examples at the same moment, and because the average of many adjustments is steadier than any single one. The DeepSeek-V4 paper reports a batch of 75.5 million tokens for most of the training of its smaller model. SmolLM2 was trained on 11 trillion tokens, which its paper calls "approximately two epochs" of its data.

Write the batch version. One step takes a list of examples, averages `error * x` over them, and moves `w` once.

<py-cell id="d1-batch" title="Exercise · one step on a batch">
<script type="text/x-python" data-part="starter">
data = [(1, 3), (2, 6), (3, 9)]

def batch_step(w, batch, step_size):
    total = 0.0
    for x, y in batch:
        error = w * x - y
        total += ____                      # this example's adjustment, before the step size
    return w - step_size * ____            # move once, by the average adjustment

w = 0.0
for epoch in range(1, 6):
    w = batch_step(w, data, step_size=0.1)   # the whole dataset as one batch: one step per epoch
    print(f"epoch {epoch}   w = {w:.4f}")
</script>
<script type="text/x-python" data-part="solution">
data = [(1, 3), (2, 6), (3, 9)]

def batch_step(w, batch, step_size):
    total = 0.0
    for x, y in batch:
        error = w * x - y
        total += error * x                 # this example's adjustment, before the step size
    return w - step_size * total / len(batch)   # move once, by the average adjustment

w = 0.0
for epoch in range(1, 6):
    w = batch_step(w, data, step_size=0.1)   # the whole dataset as one batch: one step per epoch
    print(f"epoch {epoch}   w = {w:.4f}")
</script>
<script type="text/x-python" data-part="check">
_got = batch_step(0.0, [(1, 3), (2, 6), (3, 9)], 0.1)
assert isinstance(_got, (int, float)), f"batch_step should return the new w, a number. It returned {_got!r}."
assert abs(_got - 4.2) > 1e-9, "batch_step(0.0, data, 0.1) returned 4.2. You moved by the SUM of the three adjustments. Divide the total by len(batch) to get the average."
assert abs(_got - 0.6) > 1e-9, "batch_step(0.0, data, 0.1) returned 0.6. You added up the errors and left out x. Each example adds error * x."
assert abs(_got - 1.4) < 1e-9, f"batch_step(0.0, data, 0.1) should be 1.4. The three adjustments are -3, -12 and -27, their average is -14, and w becomes 0 - 0.1 * -14 = 1.4. You returned {_got!r}."
assert abs(batch_step(1.0, [(2, 10)], 0.1) - 2.6) < 1e-9, f"With a batch of one, batch_step is the same as train_step. batch_step(1.0, [(2, 10)], 0.1) should be 2.6. You returned {batch_step(1.0, [(2, 10)], 0.1)!r}."
</script>
<div data-hint>One example's adjustment is <code>error * x</code>, the same as in step 3.</div>
<div data-hint>The average is <code>total / len(batch)</code>.</div>
</py-cell>

Five epochs are five steps here. The loop in step 3 would have taken fifteen. The steps are fewer and steadier: `w` goes 1.4, 2.1467, 2.5449 and so on, towards 3.

### Loss, and where `error * x` comes from

In step 3 the rule `w - step_size * error * x` was handed to you. Here is where it comes from, without calculus.

1. Pick a number that says how wrong the model is on one example. The usual choice is the error squared: `loss = (w * x - y) ** 2`. Squaring makes it positive whether the prediction is too high or too low, and makes big misses count for more.
2. Ask: if `w` goes up by a tiny amount `d`, what happens to the loss? The prediction `w * x` goes up by `d * x`. So the error goes up by `d * x`.
3. The loss was `error²`. Now it is `(error + d * x)²`, which is `error² + 2 * error * d * x + (d * x)²`. The last part is tiny when `d` is tiny, so the loss changed by about `2 * error * x` for each unit of `d`.
4. That number, `2 * error * x`, is the **slope** of the loss at this `w`: how fast the loss rises as `w` rises. If the slope is positive, raising `w` makes things worse, so lower it. If it is negative, raise it.
5. So move `w` against the slope: `w = w - step_size * 2 * error * x`. The 2 is a constant, so it is folded into the step size. That is your rule.

Following the slope downhill, step by step, is called gradient descent. Module 1 builds it for many numbers at once, in [derivatives by nudging](#/l/1-neural-networks/derivatives-by-nudging) and [gradient descent](#/l/1-neural-networks/gradient-descent).

You can measure a slope without knowing the formula. Change `w` a little each way and see how much the loss moves.

<py-cell id="d2-slope" title="Exercise · measure the slope by nudging">
<script type="text/x-python" data-part="starter">
def loss(w, x, y):
    return (w * x - y) ** 2

def slope_by_nudging(w, x, y, d=0.0001):
    up = loss(w + d, x, y)
    down = loss(w - d, x, y)
    return ____                       # the change in loss, divided by the change in w

w, x, y = 1.0, 2, 10
error = w * x - y
print("measured:", round(slope_by_nudging(w, x, y), 4))
print("formula: ", 2 * error * x)
</script>
<script type="text/x-python" data-part="solution">
def loss(w, x, y):
    return (w * x - y) ** 2

def slope_by_nudging(w, x, y, d=0.0001):
    up = loss(w + d, x, y)
    down = loss(w - d, x, y)
    return (up - down) / (2 * d)      # the change in loss, divided by the change in w

w, x, y = 1.0, 2, 10
error = w * x - y
print("measured:", round(slope_by_nudging(w, x, y), 4))
print("formula: ", 2 * error * x)
</script>
<script type="text/x-python" data-part="check">
_got = slope_by_nudging(1.0, 2, 10)
assert isinstance(_got, (int, float)), f"slope_by_nudging should return a number. It returned {_got!r}."
assert abs(_got - -64.0) > 0.01, "You returned about -64. w moved from w - d to w + d, which is a distance of 2 * d, not d. Divide by 2 * d."
assert abs(_got - 32.0) > 0.01, "You returned about +32. The sign is flipped: use up - down, so that a loss which rises with w gives a positive slope."
assert abs(_got - -0.0064) > 0.0001, "You returned up - down without dividing. A slope is the change in loss for each unit of change in w: divide by 2 * d."
assert abs(_got - -32.0) < 0.01, f"The slope at w = 1, x = 2, y = 10 is -32: the error is -8, and 2 * -8 * 2 = -32. You returned {_got!r}. Use (up - down) / (2 * d)."
assert abs(slope_by_nudging(3.0, 2, 6)) < 0.01, f"When the prediction is exactly right the loss is at its lowest and the slope is 0. slope_by_nudging(3.0, 2, 6) returned {slope_by_nudging(3.0, 2, 6)!r}."
</script>
<div data-hint>The loss changed by <code>up - down</code> while <code>w</code> moved from <code>w - d</code> to <code>w + d</code>.</div>
<div data-hint>That is a distance of <code>2 * d</code>, so the slope is <code>(up - down) / (2 * d)</code>.</div>
</py-cell>

Both lines print `-32.0`. The slope is negative, so raising `w` lowers the loss, and the rule raises `w`. A network with a billion weights is trained the same way: find the slope of the loss for every weight, and move each one a little against its slope.

### Why a step can be too big

Break it 1 blew up at a step size of 0.5. You can see why with algebra on one example. Write the right value as 3, so that `y = 3 * x`.

1. The error is `w * x - 3 * x`, which is `(w - 3) * x`.
2. The new `w` is `w - step * (w - 3) * x * x`.
3. Subtract 3 from both sides: `new_w - 3 = (w - 3) * (1 - step * x²)`.

So each step multiplies the distance from the right answer by `1 - step * x²`. If that factor is between -1 and 1, the distance shrinks. If it is below -1, `w` overshoots and lands further away.

| Step size | Factor for x = 1 | for x = 2 | for x = 3 | One pass multiplies the distance by |
|---|---|---|---|---|
| 0.1 | 0.9 | 0.6 | 0.1 | 0.9 × 0.6 × 0.1 = 0.054 |
| 0.3 | 0.7 | -0.2 | -1.7 | 0.238 |
| 0.45 | 0.55 | -0.8 | -3.05 | 1.342 |
| 0.5 | 0.5 | -1.0 | -3.5 | 1.75 |

Check the first row against step 3: the average error went from 6 to 0.324, and 6 × 0.054 is 0.324. Check the last row against Break it 1: 6 × 1.75 is 10.5.

Note the row for 0.3. The example with `x = 3` overshoots badly on its own (factor -1.7), and the other two pull `w` back. Whether training survives depends on all the data together. That is why nobody can give you a safe learning rate for a real model from a formula. People try a few values on a short run and watch the loss.

### What a checkpoint file contains

Your `model.json` held two things: a setting (`"context": 1`) and the numbers (`"table"`). Real model repositories have the same split, in separate files. Here is every file of a small real model, SmolLM2-135M, as listed on Hugging Face:

| File | Size in bytes | What it is |
|---|---|---|
| `model.safetensors` | 269,060,552 | The weights |
| `tokenizer.json` | 2,104,556 | The tokenizer: how text becomes token ids |
| `vocab.json` | 800,662 | The tokenizer's list of tokens |
| `merges.txt` | 466,391 | The tokenizer's merge rules |
| `README.md` | 6,340 | The model card |
| `tokenizer_config.json` | 3,658 | Tokenizer settings |
| `.gitattributes` | 1,519 | Repository housekeeping |
| `special_tokens_map.json` | 831 | Names of the special tokens |
| `config.json` | 704 | The shape of the network: 30 layers, lists of 576 numbers, a vocabulary of 49,152 |
| `generation_config.json` | 111 | Default settings for generating |

Almost all of it is one file. The safetensors format is simple: 8 bytes that give the length of a header, the header as JSON, then the raw numbers. The header of this file is 30,528 bytes and names 272 arrays. Together they hold 134,515,008 numbers at 2 bytes each, which is 269,030,016 bytes. Add the header and the 8 bytes and you get 269,060,552, the size of the file to the byte. That is what "a 135M model" means: about 135 million weights.

Notice what is not in the repository: the training text (2 trillion tokens, by the model card), the training program, and any record of who has used the model since.

"Checkpoint" has a second, wider meaning. During a long training run the state is saved every so often, so that a crash does not cost weeks. A checkpoint for *resuming* holds more than the weights. PyTorch's guide says of such a general checkpoint: "It is important to also save the optimizer’s state_dict", and suggests the epoch and the latest loss as well. (The optimizer is the part of the training program that applies the nudges. It keeps numbers of its own.) The guide adds that such a checkpoint "is often 2~3 times larger than the model alone". (`state_dict` is PyTorch's name for the dictionary of a model's weights.) The file that is published for inference is the weights without that extra state.

### Why the two bills scale differently

- **Inference** cost grows with the tokens in a request: the ones you send and the ones the model writes. Every token written is one run of the model. Twice the traffic costs twice as much.
- **Training** cost grows with the tokens read, times the number of passes over them. Each token is also more expensive than in inference, because after predicting, the program has to work out an adjustment for every weight.

You can measure both shapes on the count model. The cell below trains on the same paragraph repeated 5,000, 10,000 and 20,000 times, and times one inference call on each result.

<predict-q id="p-double" kind="choice">

Before you run it: the training text doubles from row to row. What happens to the time one inference call takes?

- It doubles, like the training time
- <span data-correct>It stays about the same</span>
- It halves, because the model is better

<div slot="reveal">

**About the same.** One call looks up one row. How long that takes does not depend on how many words were read to fill the row.

</div>
</predict-q>

<py-cell id="d0-bills" title="Measure · the two bills" uses="countlm">
<script type="text/x-python" data-part="starter">
import json, time

TEXT = ("the cat sat on the mat. the cat ate the fish. "
        "the dog sat on the rug. the dog ate the bone.")

def fastest(fn, runs=3):
    """Run fn a few times and keep the shortest time. A busy machine only ever makes a run slower."""
    best = float("inf")
    for _ in range(runs):
        t0 = time.perf_counter()
        fn()
        best = min(best, time.perf_counter() - t0)
    return best

def many_calls(model, n=20000):
    for _ in range(n):
        next_probs(model, ["the"])            # one inference call: look up one row

print(f"{'words read':>10} {'train time':>11} {'model file':>11} {'one call':>10}")
for copies in (5000, 10000, 20000):           # the same text, repeated: 2x the words each row
    big_text = " ".join([TEXT] * copies)
    big = train(big_text)
    train_s = fastest(lambda: train(big_text))
    call_s = fastest(lambda: many_calls(big)) / 20000
    print(f"{copies * 22:>10,} {train_s * 1000:>8.0f} ms {len(json.dumps(big)):>5} bytes {call_s * 1e6:>7.2f} µs")
print(f"the last training run took as long as about {train_s / max(call_s, 1e-9):,.0f} inference calls")
</script>
</py-cell>

Read the output:

- **Training time about doubles when the text doubles.** The time for one call stays in the same range. Your numbers will differ from run to run, because other work on the machine gets in the way. That is why each row keeps the fastest of three runs.
- **The model file hardly grows:** 343, 354 and 355 bytes. The same sentences repeated only make the counts bigger. The file is far smaller than the text it came from.
- **The last line is the engineer's number.** One training run took as long as a very large number of calls, about 100,000 or more when we ran it. Training is one big bill. Inference is a tiny bill, paid again on every request.

Real reports let you check this arithmetic. DeepSeek wrote that training V3 "on each trillion tokens requires only 180K H800 GPU hours", on a cluster of 2,048 GPUs, and that it read 14.8 trillion tokens. Work out the bill and compare it with theirs.

<py-cell id="d3-bill" title="Exercise · redo a real training bill">
<script type="text/x-python" data-part="starter">
tokens_trillions = 14.8          # text read in pre-training
hours_per_trillion = 180_000     # GPU hours for each trillion tokens
gpus = 2048                      # GPUs in the cluster

gpu_hours = ____                 # GPU hours for the whole pre-training run
days = ____                      # days on the clock, with all the GPUs working at once

print(f"{gpu_hours:,.0f} GPU hours")
print(f"{days:.1f} days")
</script>
<script type="text/x-python" data-part="solution">
tokens_trillions = 14.8          # text read in pre-training
hours_per_trillion = 180_000     # GPU hours for each trillion tokens
gpus = 2048                      # GPUs in the cluster

gpu_hours = tokens_trillions * hours_per_trillion   # GPU hours for the whole pre-training run
days = gpu_hours / gpus / 24                         # days on the clock, with all the GPUs working at once

print(f"{gpu_hours:,.0f} GPU hours")
print(f"{days:.1f} days")
</script>
<script type="text/x-python" data-part="check">
assert abs(gpu_hours - 2_664_000) < 1, f"14.8 trillion tokens at 180,000 GPU hours per trillion is 2,664,000 GPU hours. You have {gpu_hours!r}. Multiply the two."
assert abs(days - 1300.78) > 1, "You divided by the number of GPUs and got hours on the clock, about 1,301. Divide by 24 as well to get days."
assert abs(days - 111000) > 1, "You divided by 24 only. That would be one GPU working alone. The 2,048 GPUs work at the same time: divide by gpus too."
assert abs(days - 54.2) < 0.1, f"2,664,000 GPU hours on 2,048 GPUs is about 1,301 hours on the clock, which is 54.2 days. You have {days!r}."
</script>
<div data-hint>Cost = amount of text × cost per unit of text.</div>
<div data-hint>2,048 GPUs do 2,048 GPU hours of work in one hour on the clock. Then 24 hours make a day.</div>
</py-cell>

The paper's own numbers: "costs 2664K GPU hours" and "completed in less than two months". Yours match. Training cost is tokens times cost per token, which is why the amount of training text is a headline number in the reports of open models.

Training also gets cheaper over time. Karpathy's nanochat project tracks how long it takes to train a model as good as GPT-2. Its table starts at 168 hours for OpenAI's original in 2019. The best entry, dated March 2026, is 1.65 hours on one machine with 8 GPUs. Its README puts the 2019 cost at "approximately $43,000" and a two-hour run today at about $48.

### Asking outside the training data

In step 2 the frozen model had no row for `fox`. Here is the same failure on its own. Train on one sentence, `the cat sat on the mat`, and then ask the model to continue `the dog`.

<predict-q id="p-outside" kind="choice">

What does the model do with `the dog`?

- It writes something reasonable about a dog
- It answers "I don't know"
- <span data-correct>It adds nothing: there is no row for dog, so the loop stops</span>
- It crashes with an error

<div slot="reveal">

**It adds nothing.** Run the cell to see it.

</div>
</predict-q>

<py-cell id="d0-outside" title="Experiment · ask outside the data" uses="countlm">
<script type="text/x-python" data-part="starter">
text = "the cat sat on the mat"
# Second run: remove the # from the next line, so that it has read about a dog too.
# text = text + ". the dog sat on the log"
tiny = train(text)

print("inside its data:")
for seed in range(4):
    print("  ", " ".join(generate(tiny, ["the"], 12, seed=seed)))

print("outside its data:")
print("   after 'dog':", next_probs(tiny, ["dog"]))
print("  ", " ".join(generate(tiny, ["the", "dog"], 12, seed=0)))
</script>
</py-cell>

Inside its data the model can only shuffle what it read: `the mat`, `the cat sat on the mat`, and loops such as `the cat sat on the cat sat on the cat …`. Outside its data it has nothing: `after 'dog': {}`, and `the dog` comes back unchanged.

Our model fails honestly, with an empty row. A neural model has no empty rows. It gives a probability to every token for any input at all, so outside its training data it still answers, fluently, and the answer may be wrong. An empty result here and a confident wrong answer there have the same cause: the model was asked about something its training never covered.

Remove the `#` and run again. After `dog` it now says `{'sat': 1.0}`. One more sentence of training data, and the "knowledge" is there.

### Three ways a model's behaviour changes

| | Pre-training | Fine-tuning | In-context |
|---|---|---|---|
| What it is | Training from nothing on a very large amount of text | More training, on a smaller chosen set, starting from existing weights | Putting text in the prompt |
| Do the weights change? | Yes, all of them | Yes | No |
| Who does it | A lab | A lab, or you | You, on every request |
| How long it takes | Weeks to months | Hours to days | Nothing extra |
| How long it lasts | For the life of the file | For the life of the new file | For that request |
| In this lesson | `train(TEXT)`, and step 3 | Break it 2 | The prompt in step 2, which our small model could not use |

A chat model you use has been through the first two before you meet it. Karpathy's 2023 talk describes them as two stages: pre-training, where the lab compresses a large part of the internet into the weights, and then fine-tuning into an assistant, which his slide sums up as "just swap the dataset, then continue training". Your Break it 2 was that: the same procedure, different data.

When behaviour needs to change, try the columns from right to left. A better prompt costs minutes. A fine-tune costs a project. Pre-training is out of reach for almost everyone, as the table of training runs showed.

### Common confusions, and how to sort them out

| What you hear | What is actually going on | How to check |
|---|---|---|
| "It learned my name" | The name was in the context of that conversation | Start a new conversation and ask |
| "It remembered me across chats, so it does learn" | A memory feature stored text and put it into the new prompt | Look at the memory settings. Turn the feature off and ask again |
| "It doesn't know about last month's release" | The release is after the knowledge cutoff | Look up the cutoff on the model page. Put the release notes in the prompt |
| "It says the year is last year" | A frozen model cannot know today's date | Put the date in the prompt |
| "The model got worse this week" | Under the same pinned ID the weights are the same. Something around them changed, or the name is an alias that moved, or you are seeing ordinary variation between runs | Compare the model name in your logs (is it a pinned ID or an alias?), the prompt and the settings. Run the same input several times |
| "They train on everything we type" | Using your data for a *future* model is a contract question, and it differs by product | Read the data-use page for your exact plan |
| "We fine-tuned it, so now it knows our documents" | Fine-tuning shifts behaviour. It is a poor way to store facts, and it shifts old behaviour too | Test facts and old skills before and after |
| "The loss printed `nan` or huge numbers" | The learning rate is too high, as in Break it 1 | Lower it by ten times and run a short test |
| "The weights, the parameters, the checkpoint, the model" | Mostly one thing: the file of numbers. A checkpoint for resuming training holds extra state | Ask which file, and how large |

### In production

- **Write the model ID in your logs,** with every request, and use a pinned ID, not an alias. When behaviour changes, the first question is whether the ID did.
- **A model change is a release.** New weights can be better on average and worse on your task. Keep a set of your own test cases and run it before switching.
- **Plan for the cutoff.** If your product needs fresh facts, build the path that fetches them and puts them in the prompt. Do not hope the next model will know.
- **Memory is your feature, and your data.** If the product should remember users, you store the text, you choose what goes back into the prompt, and you answer for where it is kept.
- **Two budgets.** If you fine-tune, you pay a training bill each time and an inference bill forever. Most teams have only the second.

### Harder exercises

1. Change `train` in the full script so that it takes an existing model and continues counting (the script has `continue_training`). Train on `TEXT`, then on `NEWS`, and show that the result equals training once on both, except for one number. Which number, and why?
2. In step 3, replace the data with `[(1, 3), (2, 6), (3, 9), (10, 30)]` and keep the step size at 0.1. Work out the four factors `1 - step * x²` and their product. One factor is -9, and training still survives: why? Now try a *smaller* step size, 0.05. It fails. Explain that with the same four factors.
3. Add a second number to the one-number model: predict `y = w * x + b`, with data from the rule `y = 3 * x + 1`. Write `train_step(w, b, x, y, step_size)`. The adjustment for `b` is `step_size * error`. How many passes does it take to get the average error under 0.01, and why so many more than with one number?
4. Take the break-even point from the timing cell in "Why the two bills scale differently", measure it for three sizes of text and plot calls against words. What kind of curve is it, and what does that say about a model with many users?
5. Make the count model's `next_probs` return a small probability for every known word when the row is empty, in place of `{}`. Now ask it about `dog`. Is this better or worse behaviour than the empty row? What does it have in common with a neural model?

### Optional viewing

Karpathy's one-hour talk ["Intro to Large Language Models"](https://www.youtube.com/watch?v=zjkBMFhNj_g) (22 November 2023) starts with exactly this split. The chapters are ["LLM Inference" at 0:20](https://www.youtube.com/watch?v=zjkBMFhNj_g&t=20s), ["LLM Training" at 4:17](https://www.youtube.com/watch?v=zjkBMFhNj_g&t=257s) and ["Finetuning into an Assistant" at 14:14](https://www.youtube.com/watch?v=zjkBMFhNj_g&t=854s). His slides show a model as two files on a laptop, a 140 GB file of parameters and about 500 lines of C that run it, and describe training as "compressing the internet": for one 2023 model, about 10 TB of text, 6,000 GPUs for 12 days, about $2M. Those are his rough numbers from 2023, for scale only.

In ["building makemore"](https://www.youtube.com/watch?v=PaCmpygFfXo) (7 September 2022) he trains the same kind of count table as yours, on letters. The chapter that fills the table is titled ['counting bigrams in a 2D torch tensor ("training the model")' at 12:45](https://www.youtube.com/watch?v=PaCmpygFfXo&t=765s), and inference is ["sampling from the model" at 24:02](https://www.youtube.com/watch?v=PaCmpygFfXo&t=1442s). The second half, from ["PART 2: the neural network approach: intro" at 1:02:57](https://www.youtube.com/watch?v=PaCmpygFfXo&t=3777s), reaches nearly the same table by nudging numbers, as in your step 3.

### Interview questions

**What is the difference between training and inference?**
Training reads data and changes the model's weights so that its predictions get less wrong. It is a large batch job that runs rarely. Inference runs the model with fixed weights to produce an output. It reads the weights and never writes them, costs little per call, and runs on every request.

**A user says the chatbot "learned" their preferences. What happened technically?**
Either the preferences are in the conversation, which is sent with every request, so the model reads them from its context. Or the product has a memory feature that stores text and adds it to later prompts. In neither case did the weights change.

**What is a knowledge cutoff, and how do you build around it?**
It is the date where the training data ends. The model knows nothing later and cannot tell how much time has passed. Put current facts into the prompt, through retrieval or a search tool, include today's date when it matters, and do not rely on the next model release for freshness.

**When would you fine-tune, and what does it cost you?**
When prompting cannot produce the behaviour: a fixed style or format, a narrow task done at high volume, or a smaller model that must match a larger one. The cost is a training job you own: data, evaluation, the risk that old behaviour shifts, and doing it again when the base model is replaced.

**Why can a learning rate be too high?**
Each step moves the weights against the slope of the loss, scaled by the learning rate. Too large a step jumps past the lowest point and lands where the loss is higher, so the next step is larger still, and the loss grows without limit. On the one-number model, each step multiplies the distance from the answer by `1 - step * x²`.

**Why do providers ship a new model ID and not update the old one?**
Because applications are tested against one set of weights. Changing weights under a fixed ID would change behaviour silently for every customer. A pinned ID makes a model a dependency you can version. Vendors also offer aliases that move to the newest model, for people who prefer that. Know which of the two you are calling.

**Does an API provider train on your requests?**
It is a policy question, separate from how inference works, and the answer depends on the vendor, the product and the plan. Answer by reading the current terms. Do not answer from the general idea that "models learn".

**Where does the comparison "a model is a compiled binary" stop working?**
A binary is an exact translation of source code that you can read and patch. A model is an approximation fitted to data. It can be wrong about things that were in its data, there is no line to edit to fix one answer, and rebuilding it costs a training run and gives a different model.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

In one sentence each: what does training do to a model's weights, and what does inference do to them?

<div slot="answer">

Training changes them: it reads data and adjusts the numbers so that predictions get less wrong. Inference only reads them to produce an output, and they are the same after the call as before.

</div>
</recall-q>
<recall-q id="r2">

You tell a model a fact in one chat. Why can it use the fact in that chat, and why is the fact gone in a new chat?

<div slot="answer">

In that chat, the fact is in the context: the app sends the conversation with every request, and the model reads it. A new chat starts with an empty context, and the weights were never changed, so the fact is nowhere.

</div>
</recall-q>
<recall-q id="r3" answer="1.2">

A one-number model predicts `w * x`. With `w = 0`, the example `x = 2, y = 6` and a step size of 0.1, what is `w` after one training step with the rule `w - step * error * x`?

<div slot="answer">

1.2. The prediction is 0, so the error is 0 − 6 = −6. The adjustment is 0.1 × −6 × 2 = −1.2, and subtracting it gives 0 − (−1.2) = 1.2. The prediction was too low, so `w` went up.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="karpathy-intro-llms-talk,karpathy-makemore-1-count-table,karpathy-nanochat,deepseek-v3-report,smollm2-paper,llama31-model-card,smollm2-135m-files,safetensors-format,pytorch-saving-loading,anthropic-model-ids-versioning,anthropic-data-use-commercial,openai-data-controls,gemini-api-terms"></res-list>
