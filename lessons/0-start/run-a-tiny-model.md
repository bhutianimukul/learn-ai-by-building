---
id: 0-start/run-a-tiny-model
title: Run a tiny model
build: The generate loop: the dozen lines of code that turn what a model returns into text.
minutes: 20
moving: false
checked: 2026-12-25
review_after: 2027-06-23
needs: []
widget: run-a-tiny-model
sources:
  - Eldan and Li, TinyStories: How Small Can Language Models Be and Still Speak Coherent English? | https://arxiv.org/abs/2305.07759 | 2023-05-12
  - roneneldan, TinyStories-3M model card and config.json | https://huggingface.co/roneneldan/TinyStories-3M | 2023-05-17
  - onnx-community, TinyStories-3M-ONNX model files | https://huggingface.co/onnx-community/TinyStories-3M-ONNX | 2025-03-12
  - Hugging Face TB, SmolLM2-135M model card | https://huggingface.co/HuggingFaceTB/SmolLM2-135M | 2025-02-06
  - onnx-community, SmolLM2-135M-ONNX model card | https://huggingface.co/onnx-community/SmolLM2-135M-ONNX | 2025-09-29
  - Hugging Face, Transformers.js documentation | https://huggingface.co/docs/transformers.js/index | opened 2026-12-25
  - Karpathy, [1hr Talk] Intro to Large Language Models | https://www.youtube.com/watch?v=zjkBMFhNj_g | 2023-11-22
  - Karpathy, llama2.c run.c | https://github.com/karpathy/llama2.c/blob/master/run.c | 2023-11-28
  - Anthropic, Create a Message (API reference) | https://platform.claude.com/docs/en/api/messages/create | opened 2026-12-25
  - Anthropic, Models overview | https://platform.claude.com/docs/en/models/overview | opened 2026-12-25
  - Anthropic, OpenAI SDK compatibility | https://platform.claude.com/docs/en/cli-sdks-libraries/libraries/openai-sdk | opened 2026-12-25
  - OpenAI, Create a model response (API reference) | https://developers.openai.com/api/reference/resources/responses/methods/create | opened 2026-12-25
  - OpenAI, Using GPT-6 | https://developers.openai.com/api/docs/guides/latest-model/gpt-6-astra.md | opened 2026-12-25
  - OpenAI, Using GPT-6.2 | https://developers.openai.com/api/docs/guides/latest-model/gpt-6.2-astra.md | opened 2026-12-25
  - OpenAI, Using GPT-6.3 | https://developers.openai.com/api/docs/guides/latest-model/gpt-6.3-astra.md | opened 2026-12-25
  - OpenAI, Conversation state | https://developers.openai.com/api/docs/guides/conversation-state | opened 2026-12-25
  - OpenAI, GPT-6.3 Astra model page | https://developers.openai.com/api/docs/models/gpt-6.3-astra | opened 2026-12-25
  - Google, Generating content (Gemini API reference) | https://aistudio.google.com/api-reference/generate-content | opened 2026-12-25
  - Google, Gemini models | https://aistudio.google.com/docs/models | opened 2026-12-25
  - Google AI Developers Forum, Missing logprobs support in the newest Gemini models (3.1 Pro, 3.6 Flash) on Vertex AI and AI Studio, staff reply | https://discuss.ai.google.dev/t/missing-logprobs-support-in-the-newest-gemini-models-3-1-pro-3-6-flash-on-vertex-ai-and-ai-studio/176557 | 2026-08-05
  - Chrome for Developers, The Prompt API | https://developer.chrome.com/docs/ai/prompt-api | 2026-10-21
  - DeepSeek, DeepSeek-V4.1-Flash model files | https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214 | 2026-12-14
  - Moonshot AI, Kimi-K3.1-Pro model files | https://huggingface.co/moonshotai/Kimi-K3.1-Pro | 2026-12-17
  - Polo Club of Data Science, Transformer Explainer | https://poloclub.github.io/transformer-explainer/ | opened 2026-12-25
  - Bycroft, LLM Visualization | https://bbycroft.net/llm | opened 2026-12-25
  - 3Blue1Brown, Large Language Models explained briefly | https://www.3blue1brown.com/lessons/mini-llm | 2024-11-20
---

You are about to run a real language model on your own machine, inside this page. It does exactly one thing. By the end of this lesson you will have written the dozen lines of code that turn that one thing into writing.

Every lesson here works the same way: you guess, you play with something live, you build it in code, then you break it on purpose. Guess first, even with no idea. A wrong guess costs nothing.

## Predict

<predict-q id="p-output" kind="choice">

A small language model is given the text `Once upon a time, there was a little`. It runs once. What comes out?

- One word: `girl`
- <span data-correct>50,257 numbers: a probability for every piece of text it knows</span>
- The rest of the sentence: `girl named Lily.`
- The five most likely next words, each with a score

<div slot="reveal">

**50,257 numbers.** This model reads and writes text in pieces called [[tokens|token]]. A token is a small piece of text: often a whole word, sometimes part of a word or one punctuation mark. This model knows 50,257 of them. (You build the program that cuts text into tokens in [Tokenization](#/l/2-language-models/tokenization-bpe). You do not need it here.)

Each time the model runs, it gives every one of those tokens a probability: a number from 0% to 100% that says how likely that token is to come next. ` girl` gets about 67%, ` boy` about 22%, and so on, down to tokens with almost nothing.

It does not choose one. It does not write a sentence. Something else does that, and in this lesson you write that something.

</div>
</predict-q>

## Play

This is a real model called TinyStories-3M. It is small and open: anyone can download it. It was trained on short stories for small children and nothing else. "Trained" means that a program set the model's numbers by showing it those stories. So it knows stories and no facts.

Press **Load the model**. It downloads about 23 MB once, then runs in your browser. Nothing you type leaves your machine. The text in its box is the [[prompt]]: the text you give a model to continue.

<model-play id="mp-play" prompt="Once upon a time, there was a little"></model-play>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 258" role="img" aria-label="The model drawn as a box. The tokens so far go in at the top. A bar chart of probabilities comes out at the bottom: girl 67 percent, boy 22 percent, and 50,255 more.">
  <text x="14" y="26" font-size="17" class="soft">tokens so far</text>
  <text x="14" y="52" font-size="20">"… there was a little"</text>
  <path class="ink" d="M70 62 L70 84 M63 76 L70 86 L77 76"/>
  <path class="ink hl" d="M22 92 Q16 118 26 138 L150 139 Q162 116 154 92 Q88 86 22 92 Z"/>
  <text x="52" y="124" font-size="24">model</text>
  <path class="ink" d="M70 146 L70 168 M63 160 L70 170 L77 160"/>
  <text x="14" y="194" font-size="19">girl</text>
  <path class="ink hl" d="M62 188 L196 188"/>
  <text x="204" y="194" font-size="17">67%</text>
  <text x="14" y="218" font-size="19">boy</text>
  <path class="ink" d="M62 212 L106 212"/>
  <text x="114" y="218" font-size="17">22%</text>
  <text x="14" y="242" font-size="17" class="soft">… and 50,255 more numbers</text>
  <text x="176" y="118" font-size="16" class="soft">it never</text>
  <text x="176" y="138" font-size="16" class="soft">picks one</text>
</svg>
</figure>

Three things to try, in this order:

1. **Read the bars.** Each bar is one token and its probability of coming next: ` girl` about 67%, ` boy` about 22%. The mark `␣` stands for a space. This model's tokens usually carry the space in front of the word.
2. **Press Show top 50.** The list goes on. Every one of the 50,257 tokens has a number, and none is exactly zero. The top ten hold about 96% between them. Press **Show top 10** to fold the list again.
3. **Click the ` girl` bar.** The token is added to your text and the model runs again on the longer text. Click the top bar five more times. Then click a bar that is *not* at the top, and watch the story turn.

In step 3 you wrote a story with a model that cannot write. The model gave probabilities. You picked a token, added it to the text, and asked again.

## The idea

### One call, one list of numbers

A [[language model|language-model]] is a function. Its input is the tokens so far. Its output is one number for every token in its [[vocabulary]], the full list of tokens it knows. Each number is the probability that this token comes next.

Think of it as a pure function, like `sorted()`: same input, same output, nothing kept between calls. The comparison stops at what is inside. Nobody wrote this function's body. It is a few million numbers, called [[parameters|parameter]], and the training program adjusted them until the output fitted children's stories. [Modules 1 to 3](#/map) open that box. Here it stays closed.

A list of probabilities like this one is called a [[probability distribution|probability-distribution]]: every number is between 0 and 1. The bars showed them in percent.

<predict-q id="p-sum" kind="number" answer="100">

` girl` had about 67% and ` boy` about 22%. Those two make about 89%. What do all 50,257 probabilities add up to, in percent?

<div slot="reveal">

**100**, or 1 as fractions. That is the other half of what "distribution" means: the numbers add up to 1. The model is certain that *some* token comes next, and only spreads its bet over which one.

</div>
</predict-q>

### The loop is your code

One call gives a list of probabilities and no text. To get text, code *around* the model must call it, pick one token from the list, add that token to the end of the text, and go round again. That code is the [[generate loop|generate-loop]]. You ran it by hand when you clicked the bars.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="The generate loop. Tokens go into the model, probabilities come out, one token is picked. An arrow carries the picked token back to the end of the tokens. The arrow is labelled: this arrow is your code, not the model.">
  <text x="96" y="30" font-size="19">tokens</text>
  <path class="ink" d="M124 40 L124 62 M117 54 L124 64 L131 54"/>
  <path class="ink" d="M78 70 Q72 92 82 110 L170 111 Q180 92 172 70 Q124 64 78 70 Z"/>
  <text x="98" y="98" font-size="22">model</text>
  <path class="ink" d="M124 118 L124 140 M117 132 L124 142 L131 132"/>
  <text x="74" y="166" font-size="19">probabilities</text>
  <path class="ink" d="M124 176 L124 196 M117 188 L124 198 L131 188"/>
  <text x="84" y="222" font-size="19">pick one</text>
  <path class="ink hl" d="M168 216 Q262 200 262 118 Q262 34 172 24 M184 16 L170 24 L182 34"/>
  <text x="182" y="100" font-size="17">this arrow</text>
  <text x="182" y="122" font-size="17">is YOUR code,</text>
  <text x="182" y="144" font-size="17">not the model</text>
</svg>
</figure>

Now a program does it, on the real model. The **Pick** setting below starts on **Greedy**: always take the token with the highest probability. Press **Run the loop**, then press play, or step with the arrow buttons. The player stops twice to ask you something. From step 2 on, click the **model** box to see its top 20.

<gen-loop id="gl" prompt="Once upon a time" steps="6"></gen-loop>

<flow-player flow="generate-loop" input-from="#gl" title="The generate loop, on the real model"></flow-player>

That run always took the top token. The name for this rule is [[greedy|greedy-decoding]] picking. The same text in gives the same text out, every time.

Now set **Pick** to **Sample** and press **Run the loop** again. To sample is to pick at random, with each token's chance equal to its probability: a token with 80% is picked 80 times in 100. A random number, `r`, decides. The **Seed** box sets which random numbers you get. A [[seed]] is the number a random generator starts from: the same seed gives the same numbers in the same order, so with seed 7 you see what we saw. The player asks one new question. Then drag the slider to step 9, the third pick: `r` lands on ` were`, a token with only about 2%, and the story becomes one about two friends.

So when someone says "the model wrote X", read it as "X was [[sampled|sampling]]". Roll again and it writes something else.

### No memory

Each call starts from nothing. The model does not know that it was called a moment ago. The only thing that carries over is the text, because your loop sends *all* of it again.

The box below asks about Tom's pet.

<model-play id="mp-mem" prompt="Tom has a dog. Lily has a cat. Tom loves his"></model-play>

<predict-q id="p-memory" kind="choice">

The top token is ` dog`, at about 71%. Suppose you delete the first two sentences, so that the box holds only `Tom loves his`. What happens to ` dog`? Answer first, then do it.

- It stays near 71%: the model was told about the dog a moment ago
- <span data-correct>It falls below 10%: the model only has the text in the box</span>
- It falls to exactly 0%

<div slot="reveal">

**It falls to about 9%**, and ` mom` moves to the top with about 10%. For the model there is no dog any more, because the dog was only ever in the text.

A chat with a model works the same way. The model does not remember your earlier messages. The app sends the whole conversation again, every time. You build that in [Messages](#/l/0-start/messages).

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 440 158" role="img" aria-label="A common mistake, crossed out: the model remembers our chat. The right version: you resend everything, every time.">
  <text x="14" y="38" font-size="23">the model remembers our chat</text>
  <path class="ink no" d="M8 33 L318 25"/>
  <text x="332" y="38" font-size="18" class="soft">no</text>
  <path class="ink" d="M44 52 L44 78 M37 70 L44 80 L51 70"/>
  <text x="14" y="112" font-size="23">you resend everything, every time</text>
  <path class="ink hl" d="M12 122 Q170 130 352 120"/>
  <text x="14" y="142" font-size="16" class="soft">the text is the only memory there is</text>
</svg>
</figure>

## Code along

Now you write the loop. Python on this page cannot reach the model in the boxes above, so you get a stand-in: a function `next_probs(tokens)`.

The stand-in is **not** a real model. It is a table typed by hand: 52 rows, 31 tokens, a toy world of one-line stories. Nothing in it was learned, and its tokens are whole words. What it shares with the real model is the interface: tokens go in, and one probability for every token in its vocabulary comes out. So the loop you write here is the loop that drove the real model above.

Run this to read the start of its table.

<py-cell id="s0-table" title="The stand-in model, all of it" uses="toy_story_model">
<script type="text/x-python" data-part="starter">
print(len(VOCAB), "tokens:", VOCAB)
print()
print(len(TABLE), "rows. The first ten:")
show_table(10)            # change this to show_table() to read every row
</script>
</py-cell>

Read the third row: after `'a' 'time'` comes `','` with 0.8 or `'there'` with 0.2. Those two numbers were copied from the real model. A row looks at the last two tokens and at nothing before them.

Four steps follow. Each cell has a gap marked `____`. Replace it with your code and press **Run**. A check then tells you what it saw. **Hint** gives one hint at a time.

### Step 1: call the model once

<py-cell id="s1-call" title="Step 1 · one call" uses="toy_story_model">
<script type="text/x-python" data-part="starter">
tokens = ["once", "upon", "a", "time"]
probs = ____                 # call the model: the tokens go in, the probabilities come out

print(len(probs), "numbers came back: one for each token the model knows")
print("together they add up to", round(sum(probs.values()), 6))
for token, p in probs.items():
    if p > 0:
        print(f"   {token!r:8} {p}")
</script>
<script type="text/x-python" data-part="solution">
tokens = ["once", "upon", "a", "time"]
probs = next_probs(tokens)   # call the model: the tokens go in, the probabilities come out

print(len(probs), "numbers came back: one for each token the model knows")
print("together they add up to", round(sum(probs.values()), 6))
for token, p in probs.items():
    if p > 0:
        print(f"   {token!r:8} {p}")
</script>
<script type="text/x-python" data-part="check">
assert isinstance(probs, dict), f"probs should be the dictionary that the model returns. Yours is a {type(probs).__name__}. Call the model: next_probs(tokens)."
assert probs == next_probs(["once", "upon", "a", "time"]), "probs is not what the model returns for these four tokens. Pass it the whole list: next_probs(tokens)."
</script>
<div data-hint>The model is the function <code>next_probs</code>. It takes one argument: the list of tokens.</div>
<div data-hint><code>probs = next_probs(tokens)</code></div>
</py-cell>

31 numbers came back and 29 of them are zero. The real model does the same with 50,257 numbers and no zeros.

### Step 2: pick the top token

You can see the largest number by eye: `','` with 0.8. Now make the code find it. This is the greedy rule.

<py-cell id="s2-greedy" title="Step 2 · pick_greedy" uses="toy_story_model">
<script type="text/x-python" data-part="starter">
def pick_greedy(probs):
    best_token, best_p = None, -1.0
    for token, p in probs.items():
        if ____:                     # is this token more likely than the best one so far?
            best_token, best_p = token, p
    return best_token

print(pick_greedy(next_probs(["once", "upon", "a", "time"])))
print(pick_greedy(next_probs(["there", "was", "a", "little"])))
</script>
<script type="text/x-python" data-part="solution">
def pick_greedy(probs):
    best_token, best_p = None, -1.0
    for token, p in probs.items():
        if p > best_p:               # is this token more likely than the best one so far?
            best_token, best_p = token, p
    return best_token

print(pick_greedy(next_probs(["once", "upon", "a", "time"])))
print(pick_greedy(next_probs(["there", "was", "a", "little"])))
</script>
<script type="text/x-python" data-part="check">
_got = pick_greedy({"x": 0.1, "y": 0.7, "z": 0.2})
assert _got is not None, "pick_greedy returned None, so the if was never true. best_p starts at -1.0, below every probability. Is the comparison the right way round? A token wins when its p is larger: p > best_p."
assert not isinstance(_got, (int, float)), f"pick_greedy returned the number {_got!r}. Return the token (best_token), not its probability."
assert _got != "x", 'For {"x": 0.1, "y": 0.7, "z": 0.2} you returned "x", the least likely token. The comparison is the wrong way round: you want p > best_p.'
assert _got == "y", f'For {{"x": 0.1, "y": 0.7, "z": 0.2}} the answer is "y", because 0.7 is the largest. You returned {_got!r}. The test should compare p with best_p.'
assert pick_greedy({"a": 0.5, "b": 0.5}) == "a", 'On a tie, keep the first token you met: use > and not >=. Then the same probabilities always give the same pick.'
assert pick_greedy(next_probs(["once", "upon", "a", "time"])) == ",", 'After "once upon a time" the top token is ",".'
assert pick_greedy(next_probs(["there", "was", "a", "little"])) == "girl", 'After "there was a little" the top token is "girl" (0.6).'
</script>
<div data-hint><code>best_p</code> is the highest probability seen so far. The new token wins if its <code>p</code> is higher.</div>
<div data-hint><code>if p &gt; best_p:</code></div>
</py-cell>

### Step 3: the loop

This is the whole of text generation, and you write the body of the loop yourself. It is four lines.

The loop has two ways to stop. One is a length limit, which the `for` line gives you. The other is an [[end token|end-token]]: a token that means "the text is finished". The model gives it a probability like any other token, and the loop can pick it. Here it is the string `"<end>"`, held in the name `END`.

<py-cell id="s3-loop" title="Step 3 · generate" uses="toy_story_model" needs="s2-greedy" trace>
<script type="text/x-python" data-part="starter">
def generate(tokens, max_new_tokens=30):
    tokens = list(tokens)                 # work on a copy
    for _ in range(max_new_tokens):       # stop rule 1: a length limit
        # Your four lines:
        #   1. call the model with ALL the tokens so far (as in step 1)
        #   2. pick one token from what it returns (your pick_greedy)
        #   3. add that token to the end of tokens
        #   4. stop rule 2: if the token is END, leave the loop
        ____
    return tokens

print(" ".join(generate(["once", "upon"])))
</script>
<script type="text/x-python" data-part="solution">
def generate(tokens, max_new_tokens=30):
    tokens = list(tokens)                 # work on a copy
    for _ in range(max_new_tokens):       # stop rule 1: a length limit
        probs = next_probs(tokens)        # 1. ALL the tokens so far go in, every time
        token = pick_greedy(probs)        # 2. pick one
        tokens.append(token)              # 3. add it to the end of the text
        if token == END:                  # 4. stop rule 2: the model picked its end token
            break
    return tokens

print(" ".join(generate(["once", "upon"])))
</script>
<script type="text/x-python" data-part="check">
_start = ["once", "upon"]
_got = generate(_start)
assert isinstance(_got, list), "generate should return the list of tokens. Keep the last line: return tokens."
assert _start == ["once", "upon"], "generate changed the list it was given. Keep the first line, tokens = list(tokens), so that it works on a copy."
assert len(_got) > 2, "The list never grew. After you pick a token, add it to the end: tokens.append(token)."
_odd = [_t for _t in _got if _t not in VOCAB]
assert not _odd, f"The list holds {_odd[0]!r}, which is not one of the model's tokens. Add the picked token whole: tokens.append(token). (tokens += token adds a string letter by letter.)"
assert _got[:4] == ["once", "upon", "a", "time"], f'The story should start "once upon a time". Yours starts {" ".join(_got[:4])!r}. Call the model with the whole list, next_probs(tokens), and pick with the function from step 2: pick_greedy(probs).'
_want = "once upon a time , there was a little girl named Lily . She loved to play with the ball . <end>"
assert " ".join(_got) + " " + END != _want, "Your loop stops at the right moment, but END is missing from the text. Append the token first, then test whether it is END."
assert END in _got, f"The model never reached its end token in {len(_got) - 2} new tokens. Expected: {_want}\nYou got:  {' '.join(_got)}"
assert _got[-1] == END, f"The model picked END after {_got.index(END) - 1} new tokens, but your loop carried on for {len(_got) - 1 - _got.index(END)} more. Add stop rule 2 after the append: if token == END, break."
assert " ".join(_got) == _want, f"Expected: {_want}\nYou got:  {' '.join(_got)}"
assert len(generate(["once", "upon"], max_new_tokens=5)) == 7, "With max_new_tokens=5 the result should be the 2 prompt tokens plus 5 new ones. Is the for loop still using max_new_tokens?"
</script>
<div data-hint>Line 1 is the call from step 1, on the growing list: <code>probs = next_probs(tokens)</code>.</div>
<div data-hint>Line 2 is your function from step 2: <code>token = pick_greedy(probs)</code>. Line 3 makes the list one longer: <code>tokens.append(token)</code>. Without it the model gets the same text on every call and gives the same answer for ever.</div>
<div data-hint>Line 4 is <code>if token == END:</code> with <code>break</code> under it. Put it after the append, so that END is part of the list you return.</div>
</py-cell>

The model was called 20 times to write 20 tokens. Each time it got the whole list again, two tokens at first and 21 at the end. Press **Step through** on that cell, then **Next**, and watch `tokens` grow by one each time round.

### Step 4: sample instead

Greedy picking always gives the same story. To get others, pick at random, with each token's chance equal to its probability.

<figure class="hand-note">
<svg viewBox="0 -8 440 166" role="img" aria-label="Sampling drawn as a bar from 0 to 1, cut into slices: girl takes 0.6, boy takes 0.3, dog takes 0.1. A random number r equal to 0.75 lands in the boy slice, so boy is picked.">
  <path class="ink" d="M20 60 L420 60 L420 96 L20 96 Z M260 60 L260 96 M380 60 L380 96"/>
  <text x="112" y="85" font-size="20">girl 0.6</text>
  <text x="286" y="85" font-size="20">boy 0.3</text>
  <text x="384" y="85" font-size="15">dog</text>
  <text x="14" y="118" font-size="15" class="soft">0</text>
  <text x="414" y="118" font-size="15" class="soft">1</text>
  <path class="ink hl" d="M320 22 L320 56 M312 46 L320 58 L328 46"/>
  <text x="232" y="20" font-size="19">r = 0.75</text>
  <text x="20" y="142" font-size="18">r lands in boy's slice, so "boy" is picked</text>
</svg>
</figure>

Lay the probabilities end to end as one bar from 0 to 1. Draw a random number `r` in that range. The token whose slice contains `r` wins. You saw this bar in the flow above. The seed makes the random numbers repeatable, as it did there.

<py-cell id="s4-sample" title="Step 4 · pick_sample" uses="toy_story_model" needs="s2-greedy">
<script type="text/x-python" data-part="starter">
import random

def pick_sample(probs, rng):
    r = rng.random()                  # a random number: 0 <= r < 1
    for token, p in probs.items():    # walk along the bar, one slice at a time
        ____                          # step past this token's slice: take its probability away from r
        ____                          # if r is now below 0, r was inside this slice: return the token
    return token                      # only reached through rounding error

def generate(tokens, max_new_tokens=30, seed=None):
    rng = random.Random(seed)         # a random number generator that starts from the seed
    tokens = list(tokens)
    for _ in range(max_new_tokens):
        probs = next_probs(tokens)
        token = pick_greedy(probs) if seed is None else ____     # sample when a seed is given
        tokens.append(token)
        if token == END:
            break
    return tokens

for seed in [1, 2, 3]:
    print("seed", seed, ":", " ".join(generate(["once", "upon"], seed=seed)))
print("greedy :", " ".join(generate(["once", "upon"])))
</script>
<script type="text/x-python" data-part="solution">
import random

def pick_sample(probs, rng):
    r = rng.random()                  # a random number: 0 <= r < 1
    for token, p in probs.items():    # walk along the bar, one slice at a time
        r -= p                        # step past this token's slice: take its probability away from r
        if r < 0:                     # if r is now below 0, r was inside this slice: return the token
            return token
    return token                      # only reached through rounding error

def generate(tokens, max_new_tokens=30, seed=None):
    rng = random.Random(seed)         # a random number generator that starts from the seed
    tokens = list(tokens)
    for _ in range(max_new_tokens):
        probs = next_probs(tokens)
        token = pick_greedy(probs) if seed is None else pick_sample(probs, rng)     # sample when a seed is given
        tokens.append(token)
        if token == END:
            break
    return tokens

for seed in [1, 2, 3]:
    print("seed", seed, ":", " ".join(generate(["once", "upon"], seed=seed)))
print("greedy :", " ".join(generate(["once", "upon"])))
</script>
<script type="text/x-python" data-part="check">
class _Fixed:
    def __init__(self, r):
        self.r = r
    def random(self):
        return self.r

_bar = {"girl": 0.6, "boy": 0.3, "dog": 0.1}
assert pick_sample(_bar, _Fixed(0.59)) == "girl", f'With r = 0.59 the answer is "girl": 0.59 - 0.6 is below 0, so r was inside the first slice. You returned {pick_sample(_bar, _Fixed(0.59))!r}. Two lines: take this token\'s own probability away (r -= p), then return the token as soon as r is below 0.'
assert pick_sample(_bar, _Fixed(0.75)) == "boy", f'With r = 0.75 the walk goes 0.75 - 0.6 = 0.15 (not below 0, so not "girl"), then 0.15 - 0.3 = -0.15 (below 0, so "boy"). You returned {pick_sample(_bar, _Fixed(0.75))!r}. Subtract this token\'s own probability each time: r -= p.'
assert pick_sample(_bar, _Fixed(0.95)) == "dog", f'With r = 0.95 the answer is "dog", the last slice. You returned {pick_sample(_bar, _Fixed(0.95))!r}.'
assert pick_sample(_bar, _Fixed(0.6)) == "boy", 'With r = 0.6 exactly the answer is "boy": the first slice runs from 0 up to 0.6, and 0.6 itself is the start of the next one. 0.6 - 0.6 = 0 is not below 0. Test r < 0, not r <= 0.'
_greedy = "once upon a time , there was a little girl named Lily . She loved to play with the ball . <end>"
assert " ".join(generate(["once", "upon"])) == _greedy, "Without a seed, generate should still pick greedily and give the story from step 3."
_a = generate(["once", "upon"], seed=1)
_runs = {" ".join(generate(["once", "upon"], seed=1)) for _ in range(8)}
assert len(_runs) == 1, "The same seed must give the same story, but seed 1 gave different stories on different runs. Pass the seeded generator into the picker: pick_sample(probs, rng), not the random module."
assert len({" ".join(generate(["once", "upon"], seed=_s)) for _s in range(1, 6)}) >= 3, "Different seeds should give different stories, but yours are all the same. When a seed is given, generate should call pick_sample(probs, rng)."
assert " ".join(_a) == "once upon a time , there was a girl named Lily . She loved her ball . <end>", f"Seed 1 should give: once upon a time , there was a girl named Lily . She loved her ball . <end>\nYou got: {' '.join(_a)}"
</script>
<div data-hint>Each token owns a slice of the bar as wide as its probability. Step past the slice by subtracting that probability from <code>r</code>: <code>r -= p</code>.</div>
<div data-hint>The second gap fits on one line: <code>if r &lt; 0: return token</code>.</div>
<div data-hint>The last gap calls your new function with the probabilities and the seeded generator: <code>pick_sample(probs, rng)</code>.</div>
</py-cell>

Three seeds, three stories, one model. The table did not change between them. Only `r` did. Run the cell again: seed 1 gives the same story as before, because the same seed gives the same `r` values.

That is the whole machine: a function that returns probabilities, and a loop that you now own.

One limit belongs here. "All the tokens" cannot grow for ever: a model can take only so many tokens in one call. That limit is its [[context window]]. The model in this page takes up to 256 tokens, and the largest models about a million.

[What an LLM is](#/l/0-start/what-an-llm-is) builds a first model from a table of counts and puts this same loop round it. [Sampling](#/l/0-start/sampling) rebuilds the pick, with temperature.

## Break it

All three experiments run on the real model. Load it in the Play section if you have not yet.

Each box below starts with **Temperature** at 0. [[Temperature|temperature]] is a setting of the loop, not of the model. At 0 the loop always takes the top token, like your `pick_greedy`. So the bars in these boxes show what the loop will pick: 100% for the top token and 0% for the rest.

<break-it id="b1">

**Experiment 1: write it twice.** People call these models creative. Press **Generate 20 tokens** in the box below and read the text. Before you press it a second time, predict.

<predict-q id="b1-p" kind="choice">

Will the second text differ from the first?

- Yes: a model never writes the same thing twice
- <span data-correct>No: it is the same, token for token</span>
- The same first words, then it drifts apart

</predict-q>

<model-play id="mp-b1" mode="generate" prompt="Once upon a time" controls="temperature,seed" temperature="0" seed="7"></model-play>

<div slot="why">

**The same, every time.** On our run: `Once upon a time, there was a little girl named Lily. She loved to play outside in the sunshine. One day`. The model is a fixed function, so the same tokens give the same probabilities. Greedy picking adds no chance. Nothing is left that could change.

Now drag **Temperature** to 1.00 and generate. The loop samples: on our run, with seed 7, the story was about two friends, Tom and Sue. Press **New seed** and generate again: another story.

So the "creativity" was never in the model. It is the random number in the loop, the line you wrote in step 4. The model only decides how the dice are loaded.

This is like a function that calls `random`: fix the seed and a test can rely on it. The comparison stops at hosted models. Some APIs give you no seed, and the same model on different hardware can differ in the last digits of a probability, which is sometimes enough to flip a pick. Go deeper has our own measurement of that.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: ask it a fact.** The box below starts with `The capital of France is`. Predict, then press **Generate 20 tokens**.

<predict-q id="b2-p" kind="choice">

What will this model write?

- `Paris`
- Something like "I do not know"
- <span data-correct>A fluent sentence in the style of a children's story, with no fact in it</span>
- Nothing: it has no answer, so it stops

</predict-q>

<model-play id="mp-b2" mode="generate" prompt="The capital of France is" controls="temperature" temperature="0"></model-play>

<div slot="why">

On our run: `The capital of France is a place where people go and have fun. It has many countries and people who are very nice.` It is fluent, confident and empty.

The model's own numbers for this prompt: ` a` about 19%, ` the` about 9%, and ` Paris` far down the list, around 200th, with about 0.04%. (Type the prompt into the Play box to see them.) This model only ever saw stories for small children, and "the capital of France is Paris" was not a pattern it learned.

Nothing went wrong inside the model. No lookup failed, because there is no lookup. There is one question, asked again for every token: what tends to come next in text like the text I was trained on? A large model writes `Paris` for the same reason this one writes ` a place`.

Now type `What is the capital of France?` and generate. On our run: `"I don't know," Ben said. "Maybe it is a place where people live`. That is not the model admitting anything. It is a story in which a boy says he does not know.

</div>
</break-it>

<break-it id="b3">

**Experiment 3: text it has never seen.** The box below holds `एक समय की बात है`, which is Hindi for "once upon a time". Sixteen characters. The model was trained on English only. Predict, then press **Generate 20 tokens**.

<predict-q id="b3-p" kind="choice">

What will the 20 new tokens be?

- More Hindi
- Nothing: it reports an error for text it cannot read
- Random characters: it has no idea, so every token is equally likely
- <span data-correct>English: a scrap of a word, then a children's story</span>

</predict-q>

<model-play id="mp-b3" mode="generate" prompt="एक समय की बात है" controls="temperature" temperature="0"></model-play>

<div slot="why">

On our run: `…हैing.`, some blank lines, then `The little girl was a very happy and she smiled.` It walks straight back to the only world it knows.

The model's own top token for this prompt is `ing`, at about 43%: an English word-ending, glued onto Hindi. The grey chips under the prompt show why. The 16 characters became 23 tokens, most of them shown as `�`: this model has no tokens for Hindi words and falls back to pieces of characters. ([Tokenization](#/l/2-language-models/tokenization-bpe) explains that.)

The model never refuses and never raises an error. Whatever tokens go in, 50,257 probabilities come out, and the loop turns them into confident text.

A web service answers malformed input with a 400. A model given input unlike anything it was trained on returns a 200 with a fluent body, and nothing in the response tells you. You find out by testing, which is what [module 11](#/map) is about.

</div>
</break-it>

## In real models

The model in this page is tiny and the largest models are not. The contract between a model and the code around it is the same. What lasts:

- **Tokens in, one probability per vocabulary token out.** That is the whole interface of a language model, at any size. OpenAI and Google document options that, on some models, return the top tokens "at each token position" or "at each decoding step", each with its log probability. <claim-tag kind="documented"></claim-tag> For Claude no page we read says that it works one token at a time, but its API counts and limits output in tokens. <claim-tag kind="inferred"></claim-tag>
- **Text is made by a loop outside the model, and the loop is ordinary software.** It has stop rules. Anthropic's API reports which one fired, in a field called `stop_reason`. Among its values are `end_turn` (the model reached a natural stopping point), `max_tokens` (your length limit) and `stop_sequence` (a string you chose). <claim-tag kind="documented"></claim-tag> The first two are your `END` and your `max_new_tokens`.
- **No memory between calls.** The word for this is [[stateless]]. Anthropic describes its Messages API as usable for "stateless multi-turn conversations". OpenAI: "each text generation request is independent and stateless". <claim-tag kind="documented"></claim-tag> Some services will store the conversation for you. The text is still fed back to the model each time: OpenAI notes that with its stored-conversation option, "all previous input tokens for responses in the chain are billed as input tokens".
- **"The model wrote X" means X was sampled.** Google's API reference has a `seed` field: "Seed used in decoding. If not set, the request uses a randomly generated seed." <claim-tag kind="documented"></claim-tag>

<right-now checked="2026-12-25">

**What each API lets you see of the probabilities**

Some models write private working-out before they answer. The APIs call this reasoning, and it matters below.

- **OpenAI** (Responses API): `top_logprobs` is "an integer between 0 and 20 specifying the maximum number of most likely tokens to return at each token position, each with an associated log probability". You also ask for `message.output_text.logprobs` in `include`. <claim-tag kind="documented"></claim-tag> A log probability is the logarithm of the probability: 0 means certain, and more negative means less likely. The option works only with reasoning turned off. OpenAI's GPT-6 guide says: "When reasoning effort is not `none`, remove `temperature`, `top_p`, and `top_logprobs`", and only some models allow `none`, such as GPT-6 Luna and GPT-6.1 Terra. <claim-tag kind="documented"></claim-tag> The flagship, GPT-6.3 Astra, does not offer it. The GPT-6.2 Astra guide lists `top_logprobs` under "Unsupported parameters", and the GPT-6.3 guide says to keep "most other API settings" from 6.2. No page says it in one sentence. <claim-tag kind="inferred"></claim-tag>
- **Google** (Gemini API): the reference lists `responseLogprobs`, and `logprobs` for "the number of top logprobs, including the chosen candidate, to return at each decoding step", from 0 to 20. <claim-tag kind="documented"></claim-tag> But a reply marked as Google staff on Google's developer forum, dated 5 August 2026, says "logprobs are no longer returned for 3.X models". <claim-tag kind="documented"></claim-tag> For the Gemini 4 models we found no statement either way. <claim-tag kind="not-public"></claim-tag>
- **Anthropic**: the Messages reference lists no option that returns token probabilities. Anthropic's OpenAI-compatible endpoint lists `logprobs` and `top_logprobs` as "Ignored", and the `logprobs` field of the response as "Always empty". <claim-tag kind="documented"></claim-tag> So you cannot read them for Claude. <claim-tag kind="inferred"></claim-tag>

So where an API shows the probabilities at all, it shows at most the top 20 of a very long list. (The 50,257 on this page is the tiny model's vocabulary. Every model has its own.) And it usually does so only on older models or with reasoning turned off.

**The sampling dials are disappearing on the newest hosted models**

- Anthropic's Messages reference lists no `temperature`, `top_k` or `top_p`. Its OpenAI-compatibility page says: "On Claude 4.7 and later models and Claude Mythos Preview, a `temperature` below 1 or a `top_p` other than `0.99` returns a 400 error. Omit both fields." <claim-tag kind="documented"></claim-tag>
- Google: `temperature` "is no longer supported and is silently ignored on Gemini 3.6 Flash and newer models". <claim-tag kind="documented"></claim-tag>
- OpenAI still documents `temperature` from 0 to 2, and says to omit it "if your model and reasoning effort require the default of 1". Its model guides say to omit `temperature` and `top_p` on GPT-6.2 Astra, and on the GPT-6 family whenever reasoning is not `none`. <claim-tag kind="documented"></claim-tag>

The loop still samples. You are just no longer handed the dial.

**How far this tiny model is from the large ones**

| Model | Parameters | Context window | Weights |
|---|---|---|---|
| TinyStories-3M (this page) | about 3 million by its name; 8.3 million in the released file (our count from its config) | 256 tokens in this page | open; its model card states no licence |
| SmolLM2-135M (the larger option here) | about 135 million | 256 tokens in this page | open, Apache-2.0 |
| DeepSeek-V4.1-Flash | about 763 billion | 1 million tokens | open, MIT |
| Kimi K3.1 Pro | about 2.8 trillion | 1 million tokens | open, own licence |
| Claude Fable 5.2 | not public | 1 million tokens | closed |
| GPT-6.3 Astra | not public | 1,050,000 tokens, of which at most 922,000 are input | closed |
| Gemini Carbon | not public | 1 million tokens | closed |

The context window counts the input and what the model writes back. "Weights" is another word for the parameters: an open model's file of numbers can be downloaded, a closed model's cannot. Kimi K3.1 Pro has several hundred thousand times the parameters of the model you ran. Parameter counts of the closed models are not published. <claim-tag kind="not-public"></claim-tag>

**The price of a trip round the loop.** Claude Fable 5.2: $8 per million input tokens, $40 per million output tokens. GPT-6.3 Astra: $8 and $40 for prompts under 272,000 input tokens, and $16 and $60 above that. <claim-tag kind="documented"></claim-tag>

**Seeds.** Google's reference has a `seed` field. The Anthropic and OpenAI references we read list none, and Anthropic's OpenAI-compatible endpoint lists `seed` as "Ignored". <claim-tag kind="documented"></claim-tag>

Sources: [OpenAI: create a response](https://developers.openai.com/api/reference/resources/responses/methods/create) · [OpenAI: Using GPT-6](https://developers.openai.com/api/docs/guides/latest-model/gpt-6-astra.md) · [OpenAI: Using GPT-6.2](https://developers.openai.com/api/docs/guides/latest-model/gpt-6.2-astra.md) · [OpenAI: Using GPT-6.3](https://developers.openai.com/api/docs/guides/latest-model/gpt-6.3-astra.md) · [Google: generating content](https://aistudio.google.com/api-reference/generate-content) · [Google forum: logprobs on Gemini 3.x](https://discuss.ai.google.dev/t/missing-logprobs-support-in-the-newest-gemini-models-3-1-pro-3-6-flash-on-vertex-ai-and-ai-studio/176557) · [Anthropic: create a message](https://platform.claude.com/docs/en/api/messages/create) · [Anthropic: OpenAI SDK compatibility](https://platform.claude.com/docs/en/cli-sdks-libraries/libraries/openai-sdk) · [Anthropic: models overview](https://platform.claude.com/docs/en/models/overview) · [OpenAI: GPT-6.3 Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra) · [Google: Gemini models](https://aistudio.google.com/docs/models) · [TinyStories-3M](https://huggingface.co/roneneldan/TinyStories-3M) · [SmolLM2-135M](https://huggingface.co/HuggingFaceTB/SmolLM2-135M) · [DeepSeek-V4.1-Flash](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214) · [Kimi-K3.1-Pro](https://huggingface.co/moonshotai/Kimi-K3.1-Pro)

</right-now>

You ran a model inside a browser tab by downloading 23 MB. One browser maker now builds a model API into the browser itself, and the browser downloads the model the first time a page asks for it. Read the problem and write what you would do before you open the answer.

<wild-card id="chrome-built-in-model" ask></wild-card>

**What to do with this as an engineer**

1. When a model's output surprises you, ask two separate questions. What probabilities did the model give? What did the loop do with them? They are different bugs.
2. Treat every output as one sample. If a result matters, run it several times before you believe it, and never promise a user the same answer twice.
3. If the model must know something, put it in the text you send. There is nowhere else for it to be.
4. A fluent answer is not evidence of a correct one. The tiny model was fluent about France.

## Go deeper

### The contract, written down

Here is the interface as a signature, for a model with a vocabulary of size V:

```
next_probs(tokens: list of token ids, at most the context window) -> list of V numbers
    every number is between 0 and 1
    together they add up to 1
    the same tokens always give the same list
```

Everything else you will meet in this course is either inside that function (modules 1 to 4), about how its numbers were set (modules 5 and 6), about making the call fast (module 7), or code around it (the rest).

One detail was hidden in the Play box. Hover over a bar, or move to it with the Tab key. The line under the bars shows a "raw score", called a [[logit|logits]]. That is what the model really outputs: one score per token, any number, negative ones too. A fixed formula named softmax turns the scores into probabilities that add up to 1. You build it in [Sampling](#/l/0-start/sampling), where temperature turns out to be one division applied to these scores.

The idea of generating one token at a time, each from everything before it, has a name: [[autoregressive]] generation. "Auto" because the model's own output becomes its next input.

### When the loop forgets

In step 3 the model got all the tokens so far, every time. Break that. Give the model only the last few tokens and see what it writes.

<py-cell id="d0-memory" title="Exercise · what if the loop forgets?" uses="toy_story_model" needs="s2-greedy">
<script type="text/x-python" data-part="starter">
def generate(tokens, max_new_tokens=30, context=None):
    tokens = list(tokens)
    for _ in range(max_new_tokens):
        seen = tokens if context is None else ____     # only the last `context` tokens
        probs = next_probs(seen)
        token = pick_greedy(probs)
        tokens.append(token)
        if token == END:
            break
    return tokens

print("whole text:", " ".join(generate(["once", "upon"])))
print("last token:", " ".join(generate(["once", "upon"], context=1)))
</script>
<script type="text/x-python" data-part="solution">
def generate(tokens, max_new_tokens=30, context=None):
    tokens = list(tokens)
    for _ in range(max_new_tokens):
        seen = tokens if context is None else tokens[-context:]     # only the last `context` tokens
        probs = next_probs(seen)
        token = pick_greedy(probs)
        tokens.append(token)
        if token == END:
            break
    return tokens

print("whole text:", " ".join(generate(["once", "upon"])))
print("last token:", " ".join(generate(["once", "upon"], context=1)))
</script>
<script type="text/x-python" data-part="check">
_greedy = "once upon a time , there was a little girl named Lily . She loved to play with the ball . <end>"
assert " ".join(generate(["once", "upon"])) == _greedy, "With context=None the model must still get the whole list, and write the story from step 3."
_one = generate(["once", "upon"], context=1)
assert _one[:3] != ["once", "upon", "once"], "The model was given the FIRST token every time, not the last one. tokens[:context] counts from the start. Count from the end with a negative index: tokens[-context:]."
_loop = ["once", "upon"] + ["a", "time", ",", "there", "was"] * 6
assert _one == _loop, f"With context=1 the model should see only the last token and go round in circles: once upon a time , there was a time , there was a time ...\nYou got: {' '.join(_one)}"
assert generate(["once", "upon"], context=2) == generate(["once", "upon"]), "With context=2 the story should be the same as with the whole text, because this stand-in only ever looks at the last two tokens."
</script>
<div data-hint>A slice with a negative start counts from the end: <code>tokens[-1:]</code> is a list holding only the last token.</div>
<div data-hint><code>tokens[-context:]</code>. Keep the colon: without it, <code>tokens[-context]</code> is one string, and the model wants a list.</div>
</py-cell>

`once upon a time , there was a time , there was a time ,` and so on, until the length limit cuts it off. After `a`, the model cannot tell `upon a` from `was a`, so it says `time` again, and the loop goes round for ever. The model did not get worse. It was told less.

Change `context=1` to `context=2` and the story is whole again, because this stand-in looks at two tokens and no more. The real model in this page looks at up to 256, and the largest models at about a million. That is the context window from the end of Code along. The text inside it is all a model ever knows about your conversation. When a conversation grows past the window, something has to be left out, and the model then behaves like this cell: not worse, only told less.

### The nearest thing to "not sure"

Type `def add(a, b): return` into the Play box at the top of the page. On our run the top token was ` to`, at about 14%, and a Break it box at temperature 0 went on `to the other animals.` For the story prompt the top token had about 67%. Here the best one gets about 14%. The probabilities are flatter: no token stands out. That is the nearest thing to "I am not sure" this model has. It still answers, because the loop always picks something.

### What the tiny model is

TinyStories-3M comes from a 2023 paper by Ronen Eldan and Yuanzhi Li at Microsoft Research ([arXiv 2305.07759](https://arxiv.org/abs/2305.07759), first version 12 May 2023). They asked how small a model can be and still write coherent English. Their answer was to shrink the world, not the language. They built TinyStories, "a synthetic dataset of short stories that only contain words that a typical 3 to 4-year-olds usually understand, generated by GPT-3.5 and GPT-4". Models trained on it with "below 10 million total parameters" could "still produce fluent and consistent stories with several paragraphs that are diverse and have almost perfect grammar".

That is why this model is useful here. It is fluent, so the probabilities look sensible. It knows almost nothing, so you can see that fluency and knowledge are different things. Experiment 2 would be much harder to notice on a large model.

Its published `config.json` says: 8 layers, each working with lists of 128 numbers, and a vocabulary of 50,257. The arithmetic on those shapes gives 8,278,400 parameters, of which 6,432,896 are one table with a row of 128 numbers for each token. So where does "3M" come from? The paper says "we use GPT-Neo tokenizer but only keep the top 10K most common tokens". With 10,000 rows the same arithmetic gives 3,125,504. The released file keeps all 50,257 rows. That explanation is ours: the model card states no parameter count at all.

The larger option in the Play box, SmolLM2-135M, is a general-purpose model from Hugging Face. Its card says the 135M model "was trained on 2 trillion tokens using a diverse dataset combination: FineWeb-Edu, DCLM, The Stack", and that its licence is Apache 2.0. Load it and repeat experiment 2. It was trained on far more than children's stories, so compare what it puts at the top after `The capital of France is`.

Both run in your browser through Transformers.js, a library that "uses ONNX Runtime to run models in the browser". By default "the model will be run on your CPU (via WASM)", and on the GPU if you ask for `device: 'webgpu'`. The file this page downloads for the tiny model is quantized: its numbers are stored in 8 bits each instead of 32. The full-precision file is 41.7 MB and the quantized one is 17 MB. Module 7 has a lesson on quantization.

### The probability of a whole text

The model gives a probability to one next token. From that you can work out the probability of a whole text, in small steps.

1. The stand-in is asked what follows `once upon a time`. It gives `,` 0.8. So 8 runs in 10 of a sampling loop continue with a comma.
2. Of those runs, what follows `a time ,`? `there`, with 1.0. Still 8 in 10.
3. Go on to `there was a`. Next is `little` with 0.5. Half of the 8 take it: now 4 in 10, or 0.8 × 0.5 = 0.4.
4. Each new token multiplies by its own probability.

So the probability of a text is the product of the probabilities of its tokens, each one given everything before it. For the greedy story from step 3 the factors that are not 1 are:

```
 ,    little  girl  Lily  to   play  with  the  ball
0.8 × 0.5   × 0.6 × 0.7 × 0.7 × 0.7 × 0.8 × 0.6 × 0.5  =  0.0197568
```

About 2%. Every single step was the most likely one, and still 98 sampling runs in 100 write something else. Long texts have tiny probabilities even when every step is a safe bet. That is why you will see logarithms later: adding logs is kinder to a computer than multiplying thousands of small numbers.

<py-cell id="d1-probability" title="Exercise · the probability of a story" uses="toy_story_model">
<script type="text/x-python" data-part="starter">
def story_probability(tokens, prompt_length):
    p_story = 1.0
    for i in range(prompt_length, len(tokens)):
        probs = next_probs(tokens[:i])        # what the model said just before token i was written
        p_story *= ____                       # the probability it gave to the token that WAS written
    return p_story

story = "once upon a time , there was a little girl named Lily . She loved to play with the ball . <end>".split()
print(round(story_probability(story, 2), 7))
</script>
<script type="text/x-python" data-part="solution">
def story_probability(tokens, prompt_length):
    p_story = 1.0
    for i in range(prompt_length, len(tokens)):
        probs = next_probs(tokens[:i])        # what the model said just before token i was written
        p_story *= probs[tokens[i]]           # the probability it gave to the token that WAS written
    return p_story

story = "once upon a time , there was a little girl named Lily . She loved to play with the ball . <end>".split()
print(round(story_probability(story, 2), 7))
</script>
<script type="text/x-python" data-part="check">
_p = story_probability("once upon a time ,".split(), 2)
assert abs(_p - 0.8) < 1e-9, f'For "once upon a time ," with a 2-token prompt, three tokens were written: "a" (1.0), "time" (1.0) and "," (0.8). The product is 0.8. You returned {_p!r}.'
_q = story_probability("once upon a time there".split(), 2)
assert abs(_q - 0.8) > 1e-9, 'For "once upon a time there" you returned 0.8, but "there" had only 0.2. You multiplied by the largest probability. Use the probability of the token that was really written: probs[tokens[i]].'
assert abs(_q - 0.2) < 1e-9, f'For "once upon a time there" the product is 1.0 × 1.0 × 0.2 = 0.2. You returned {_q!r}.'
_story = "once upon a time , there was a little girl named Lily . She loved to play with the ball . <end>".split()
assert abs(story_probability(_story, 2) - 0.0197568) < 1e-9, f"The greedy story should come to 0.0197568. You returned {story_probability(_story, 2)!r}."
assert story_probability(["once", "upon"], 2) == 1.0, "With nothing written after the prompt, the product is empty and the answer is 1.0."
</script>
<div data-hint><code>probs</code> is a dictionary from token to probability, and the token that was written at position <code>i</code> is <code>tokens[i]</code>.</div>
</py-cell>

### Greedy is not "the most likely text"

Greedy picking takes the best token at each step. It is tempting to think that gives the most likely text overall. It does not, and the stand-in is small enough to prove it by listing every story it can write.

<py-cell id="d2-all-stories" title="Exercise · every story the model can write" uses="toy_story_model">
<script type="text/x-python" data-part="starter">
def all_stories(tokens):
    if tokens[-1] == END:
        return [(1.0, tokens)]                    # a finished story: nothing more to multiply
    found = []
    for token, p in next_probs(tokens).items():
        if p > 0:
            for p_rest, story in all_stories(____):    # the text with this token added
                found.append((____, story))            # this step's probability times the rest
    return found

stories = all_stories(["once", "upon"])
print(len(stories), "stories. Their probabilities add up to", round(sum(p for p, _ in stories), 6))
for p, story in sorted(stories, reverse=True)[:3]:
    print(round(p, 5), " ".join(story))
</script>
<script type="text/x-python" data-part="solution">
def all_stories(tokens):
    if tokens[-1] == END:
        return [(1.0, tokens)]                    # a finished story: nothing more to multiply
    found = []
    for token, p in next_probs(tokens).items():
        if p > 0:
            for p_rest, story in all_stories(tokens + [token]):    # the text with this token added
                found.append((p * p_rest, story))                  # this step's probability times the rest
    return found

stories = all_stories(["once", "upon"])
print(len(stories), "stories. Their probabilities add up to", round(sum(p for p, _ in stories), 6))
for p, story in sorted(stories, reverse=True)[:3]:
    print(round(p, 5), " ".join(story))
</script>
<script type="text/x-python" data-part="check">
_all = all_stories(["once", "upon"])
assert isinstance(_all, list) and _all, "all_stories should return a list of (probability, story) pairs."
assert len(_all) == 198, f"The stand-in can write exactly 198 different stories from this prompt. You found {len(_all)}. The recursive call needs a NEW list with the token added: tokens + [token]. (tokens.append(token) changes the list every branch shares, and returns None.)"
_total = sum(_p for _p, _ in _all)
assert abs(_total - 1) < 1e-9, f"The probabilities of all the stories should add up to 1. Yours add up to {_total!r}. Multiply this step's probability by the rest: p * p_rest."
_best = max(_all)
assert " ".join(_best[1]) == "once upon a time , there was a girl named Lily . She loved to run . <end>", f"The most likely story should be: once upon a time , there was a girl named Lily . She loved to run . <end>\nYours is: {' '.join(_best[1])}"
assert abs(_best[0] - 0.04704) < 1e-9, f"Its probability should be 0.04704. Yours is {_best[0]!r}."
</script>
<div data-hint>The recursive call must get a new list: <code>tokens + [token]</code>.</div>
<div data-hint>The probability of a whole story is this step's <code>p</code> times the probability of everything after it: <code>p * p_rest</code>.</div>
</py-cell>

There are 198 stories and their probabilities add up to 1. So the model is also a probability distribution over whole texts, not only over next tokens.

The most likely story is `once upon a time , there was a girl named Lily . She loved to run . <end>`, at 0.047. The greedy story, at 0.0198, is less than half as likely. Greedy went wrong at `there was a`: it took `little` (0.5) over `girl` (0.4), and then had to pay another 0.6 to reach `girl` anyway. 0.5 × 0.6 = 0.3, which is less than 0.4. A search that keeps several candidate texts alive instead of one is called beam search. You build it in [module 3](#/map).

### Why text arrives a few words at a time

Because the loop makes one token per call, each token exists before the next call starts. A program can hand it to the user straight away. That is all "streaming" is.

<py-cell id="d3-stream" title="Exercise · stream the tokens" uses="toy_story_model" needs="s2-greedy">
<script type="text/x-python" data-part="starter">
def generate_stream(tokens, max_new_tokens=30):
    tokens = list(tokens)
    for _ in range(max_new_tokens):
        token = pick_greedy(next_probs(tokens))
        tokens.append(token)
        ____                          # hand this one token to the caller now, then carry on
        if token == END:
            return

for token in generate_stream(["once", "upon"]):
    print(token, end=" ")
</script>
<script type="text/x-python" data-part="solution">
def generate_stream(tokens, max_new_tokens=30):
    tokens = list(tokens)
    for _ in range(max_new_tokens):
        token = pick_greedy(next_probs(tokens))
        tokens.append(token)
        yield token                   # hand this one token to the caller now, then carry on
        if token == END:
            return

for token in generate_stream(["once", "upon"]):
    print(token, end=" ")
</script>
<script type="text/x-python" data-part="check">
import types
_g = generate_stream(["once", "upon"])
assert isinstance(_g, types.GeneratorType), f"generate_stream should be a generator, so that each token reaches the caller as soon as it exists. Yours returned a {type(_g).__name__}. Use yield token. (return would end the function at the first token.)"
_out = list(_g)
assert all(isinstance(_t, str) for _t in _out), "Each item of the stream should be one token, a string. Yield token (the new one), not tokens (the whole list)."
assert _out[:2] == ["a", "time"], f'The stream should hold only the NEW tokens, starting "a", "time". Yours starts {_out[:2]!r}.'
assert " ".join(_out) == "a time , there was a little girl named Lily . She loved to play with the ball . <end>", f"Expected the 20 new tokens of the greedy story. You got: {' '.join(str(_t) for _t in _out)}"
assert len(list(generate_stream(["once", "upon"], max_new_tokens=3))) == 3, "With max_new_tokens=3 the stream should give exactly 3 tokens."
</script>
<div data-hint>Python's <code>yield</code> pauses a function, gives one value to the caller, and continues when the caller asks for the next one. A function that uses it is called a generator.</div>
</py-cell>

Anthropic's API has a `stream` option, "whether to incrementally stream the response using server-sent events". It is this `yield`, carried over HTTP. You build the receiving end in [Streaming](#/l/8-building/streaming).

### What the loop costs

Writing N tokens takes N calls to the model. Each call reads all the tokens so far. So the 20th token costs more than the first, and a long answer costs much more than a short one. Look under any Play box: the last line says how long one prediction takes on your machine. Generating 20 tokens is 20 of those.

The loop in this page really does read the whole text again for every token. Real servers do not. They keep the intermediate results for the tokens they have already read and compute only what the new token adds. That store is called the KV cache, and [module 7](#/map) has a lesson on it. It changes the cost, not the contract: the output is the same as if everything had been read again.

It also fits how APIs charge. Price lists ask more for an output token than for an input token (the Right now box above has today's numbers). An input token is read once. An output token is one full trip round the loop. The link between the two is our reading: the price lists give no reason.

### How the loop stops

A loop needs a stop rule, and "the model is finished" is not something the model can say except by picking a token. So the vocabulary holds a [[special token|special-token]] that means "end of text". The tiny model's config names id 50256 as its end token. In the vocabulary it uses, that id is `<|endoftext|>`. How a model learns when to pick it is part of training, in module 5.

Three stop rules you will meet first:

| Rule | In your code | In Anthropic's API |
|---|---|---|
| The model picked its end token | `if token == END: break` | `stop_reason: "end_turn"` |
| A length limit | `range(max_new_tokens)` | `max_tokens`, giving `stop_reason: "max_tokens"` |
| The text contains a string you named | not built here | `stop_sequences`, giving `stop_reason: "stop_sequence"` |

A reply that stops in the middle of a sentence hit the second rule. The model did not decide to stop there. The loop ran out of budget.

Anthropic's reference lists more values of `stop_reason` than these three: `tool_use`, `pause_turn`, `refusal`, `model_context_window_exceeded` and `schema_enforcement_failed`. They belong to features this lesson does not cover.

### Where "same input, same output" bends

Three things make real systems less repeatable than your cells.

- **Sampling without a seed.** If the loop draws random numbers and you cannot set the seed, two runs differ by design.
- **Arithmetic.** A model is millions of multiplications and additions on numbers with limited precision. Different hardware, or a different library, can do them in a different order and round differently. The local model in this page gave 66.7% and 67.5% for the same token on two backends in one of our tests. That is why this lesson says "about 67%". When two tokens are nearly tied, a difference that small flips the pick, and after that the two texts share nothing.
- **Hidden text.** A product may add text before yours: instructions, the date, earlier messages. Then "the same input" is not the same input.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The output repeats one phrase for ever | The loop feeds back too little text, or greedy picking fell into a cycle | Print exactly what goes into the model on each call. Then try sampling |
| The same answer on every run, when you wanted variety | Temperature 0, or a fixed seed | Print the picking settings. Change the seed |
| A different answer on every run, when you wanted the same | Sampling with no seed | Pick greedily, or fix the seed if the API has one. Hosted models may still vary |
| The reply stops mid-sentence | The length limit fired, not the end token | Read the stop reason before you read the text |
| The model "forgot" what was said earlier | The earlier text was not sent, or was cut to fit the window | Log the full input of the call that went wrong |
| Fluent nonsense on unusual input | Text unlike the training data. The model cannot refuse | Look at the probabilities if you can: flat ones are a warning. Test on real inputs |
| `generate` never ends | No length limit, and the end token is never picked | Always keep a limit. Check that you compare with the right end token |
| A result you cannot reproduce from a bug report | Only the output was logged | Log the model id, the full input, the picking settings and the seed |

### In production

- **Greedy or sampled?** Greedy is repeatable, and it can fall into a cycle, as the bug table above says. Sampling is varied, and now and then picks a token that sends the text somewhere bad. Tasks with one right answer (pulling a date out of an email) want low randomness. Tasks with many good answers (a draft) want some. The dials that set this are the next lesson on this topic, [Sampling](#/l/0-start/sampling).
- **Budget the loop.** Set the length limit for the job. Too low cuts answers off. Too high lets a runaway output bill you for thousands of tokens.
- **Put state in your own storage.** The model keeps nothing. If a conversation matters, your system stores it and decides what to send back each turn. That decision has a name, context engineering, and module 10 comes back to it.
- **Log the input, not only the output.** Since the output is a function of the tokens and a random draw, a bug report without the exact input cannot be reproduced.

### Harder exercises

1. Add a third stop rule to `generate`: a `stop` argument, a list of tokens such as `["."]`. Stop after the first sentence. Should the stop token be kept in the output? Look at what Google's reference says about its own stop sequences, then decide.
2. Run `generate(["once", "upon"], seed=s)` for seeds 1 to 2,000 and count how often each whole story appears. Compare the counts with the probabilities from `all_stories`. How many runs before the most likely story shows up as the most common one?
3. Write `pick_top_k(probs, k, rng)`: keep only the k most likely tokens, divide each by their sum so that they add up to 1 again, then sample. Check that k = 1 is `pick_greedy`.
4. Make the stand-in read three tokens instead of two, by adding rows keyed on three tokens for the places where two are not enough (`play with` → `her` or `his` should depend on the name). How many rows did you need? What does that say about tables as models, and why the real thing is not a table?
5. In the Play box, find a prompt of at most six words whose top token has under 5%. Then find one whose top token has over 99%. What do the two prompts tell you about what this model learned?

### Interview questions

**What does a language model output?**
One probability for every token in its vocabulary: a distribution over the next token, given the tokens so far. Not a word and not a sentence. Text comes from a loop around the model that picks a token, appends it and calls again.

**The same prompt gives different answers on different runs. Why? How would you make it repeatable?**
The loop samples from the distribution with a random number. Pick greedily (temperature 0) or fix the seed. Say also that hosted models can vary anyway, from hardware arithmetic or from an API with no seed, so "repeatable" has to be tested, not assumed.

**How does a chat model remember what I said earlier?**
It does not. Each call is independent. The application sends the whole conversation, or a chosen part of it, with every request, and the model reads it again. When the conversation outgrows the context window, something has to be dropped or summarised.

**Why does a model give a confident wrong answer instead of saying it does not know?**
Because it always returns a distribution and the loop always picks from it. There is no separate path for "no answer". "I do not know" is itself a run of tokens, and it comes out only if the model gives those tokens a high probability.

**Is greedy decoding the same as finding the most likely output?**
No. Greedy takes the best token at each step. The most likely whole text can begin with a token that was not the best at its step. Give a small example, such as 0.5 × 0.6 against 0.4 × 1.0.

**Why does an output token cost more to produce than an input token?**
The input is read in one pass. Every output token is another call of the model, which has to take account of everything before it. Mention the KV cache as what keeps this practical.

**Why did the reply stop in the middle of a sentence?**
The loop hit its length limit before the model picked its end token. Read the stop reason, and raise the limit or ask for a shorter answer.

Optional viewing: Karpathy's one-hour talk ["Intro to Large Language Models"](https://www.youtube.com/watch?v=zjkBMFhNj_g) (22 November 2023). By their titles, the chapters nearest to this lesson are ["LLM Inference" at 0:20](https://www.youtube.com/watch?v=zjkBMFhNj_g&t=20s) and ["LLM dreams" at 8:58](https://www.youtube.com/watch?v=zjkBMFhNj_g&t=538s). In the description he links [`run.c`](https://github.com/karpathy/llama2.c/blob/master/run.c), his 973-line C program that runs a small Llama model. Its `generate` function is your step 3: a `while` loop that calls `forward`, then `sample`, then sets `token = next`. One difference: it passes `forward` only the newest token, because it keeps what it worked out for the earlier ones. That is the cache described under "What the loop costs".

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="a probability for every token in its vocabulary">

A language model is called once. What goes in, and exactly what comes out?

<div slot="answer">

The tokens so far go in. One probability for every token in its vocabulary comes out (50,257 numbers for the model in this lesson), and together they add up to 1. It does not pick a token and it does not write text.

</div>
</recall-q>
<recall-q id="r2">

Write the generate loop from memory, in four steps. Which of them are the model, and which are your code?

<div slot="answer">

1. Call the model with all the tokens so far. 2. Pick one token from the probabilities, the top one or a sampled one. 3. Append it to the tokens. 4. Stop at the end token or the length limit, otherwise go back to 1. Only the call in step 1 is the model. Picking, appending, repeating and stopping are ordinary code around it.

</div>
</recall-q>
<recall-q id="r3">

A teammate says: "I told the model my name in the last request, so it knows it now." What is wrong with that, and what must the code do?

<div slot="answer">

The model keeps nothing between calls. It knows only the tokens in the current call. To use the name, the code must send the earlier text again as part of the next input.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="3b1b-llms-explained-briefly,karpathy-intro-to-llms,karpathy-llama2c-run,transformer-explainer,bycroft-llm-visualization,tinystories-paper,transformers-js-docs,openai-logprobs-cookbook"></res-list>
