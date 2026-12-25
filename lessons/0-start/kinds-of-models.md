---
id: 0-start/kinds-of-models
title: Base, chat and reasoning models; open and closed
build: Send one prompt to a base model and a chat model, see the exact text each receives, then write the wrapper and the bill for a reasoning model by hand.
minutes: 20
moving: true
checked: 2026-12-25
review_after: 2027-01-24
needs: ["next-token-prediction", "messages-list", "training-vs-inference"]
widget: kinds-of-models
sources:
  - Hugging Face, Chat templates (Transformers documentation) | https://huggingface.co/docs/transformers/chat_templating | opened 2026-12-25
  - Hugging Face TB, SmolLM2-135M model card | https://huggingface.co/HuggingFaceTB/SmolLM2-135M | opened 2026-12-25
  - Hugging Face TB, SmolLM2-135M-Instruct model card | https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct | opened 2026-12-25
  - Hugging Face TB, SmolLM2-135M-Instruct tokenizer_config.json | https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct/blob/main/tokenizer_config.json | opened 2026-12-25
  - Qwen, Qwen3-0.6B model card | https://huggingface.co/Qwen/Qwen3-0.6B | 2025-04-27
  - DeepSeek-AI, DeepSeek-R1 paper (arXiv 2501.12948) | https://arxiv.org/abs/2501.12948 | opened 2026-12-25
  - Meta, Llama 4 use policy (GitHub copy) | https://github.com/meta-llama/llama-models/blob/main/models/llama4/USE_POLICY.md | opened 2026-12-25
  - Meta, Muse Glimmer 1.5 usage policy | https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B/blob/main/USAGE_POLICY.md | opened 2026-12-25
  - Open Source Initiative, Open Source AI FAQ | https://opensource.org/ai/faq | opened 2026-12-25
  - OpenAI, Models | https://developers.openai.com/api/docs/models | opened 2026-12-25
  - Google, Gemini models | https://aistudio.google.com/docs/models | opened 2026-12-25
  - Qwen, Qwen3-0.6B tokenizer_config.json | https://huggingface.co/Qwen/Qwen3-0.6B/blob/main/tokenizer_config.json | opened 2026-12-25
  - ONNX Community, Qwen3-0.6B-ONNX | https://huggingface.co/onnx-community/Qwen3-0.6B-ONNX | opened 2026-12-25
  - DeepSeek, DeepSeek-R1 model card | https://huggingface.co/deepseek-ai/DeepSeek-R1 | 2025-01-20
  - Anthropic, Thinking | https://platform.claude.com/docs/en/build-with-claude/thinking | opened 2026-12-25
  - Anthropic, Thinking pricing | https://platform.claude.com/docs/en/build-with-claude/thinking/pricing | opened 2026-12-25
  - Anthropic, Adaptive thinking | https://platform.claude.com/docs/en/build-with-claude/thinking/adaptive | opened 2026-12-25
  - Anthropic, Thinking configuration | https://platform.claude.com/docs/en/build-with-claude/thinking/reference/configuration | opened 2026-12-25
  - Anthropic, Effort | https://platform.claude.com/docs/en/build-with-claude/effort | opened 2026-12-25
  - Anthropic, Models overview | https://platform.claude.com/docs/en/models/overview | opened 2026-12-25
  - OpenAI, Reasoning models | https://developers.openai.com/api/docs/guides/reasoning | opened 2026-12-25
  - OpenAI, Completions API | https://developers.openai.com/api/docs/guides/completions | opened 2026-12-25
  - OpenAI, Deprecations | https://developers.openai.com/api/docs/deprecations | opened 2026-12-25
  - Google, Thinking (Gemini API) | https://aistudio.google.com/docs/thinking | opened 2026-12-25
  - Google, Gemini API pricing | https://aistudio.google.com/docs/pricing | opened 2026-12-25
  - Open Source Initiative, The Open Source AI Definition 1.0 | https://opensource.org/ai/open-source-ai-definition | opened 2026-12-25
  - Apache Software Foundation, Apache License 2.0 | https://www.apache.org/licenses/LICENSE-2.0.txt | 2004-01
  - Qwen, Qwen4-35B-A3B LICENSE | https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/main/LICENSE | opened 2026-12-25
  - DeepSeek, DeepSeek-V4.1-Flash-1214 LICENSE | https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214/blob/main/LICENSE | opened 2026-12-25
  - OpenAI, gpt-oss-20b LICENSE | https://huggingface.co/openai/gpt-oss-20b/blob/main/LICENSE | opened 2026-12-25
  - Google, Gemma 4 12B model card | https://huggingface.co/google/gemma-4-12B | opened 2026-12-25
  - Google, Gemma 4 license (Apache License 2.0) | https://ai.google.dev/gemma/docs/gemma_4_license | opened 2026-12-25
  - Meta, Muse Glimmer 1.5 30B LICENSE | https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B/blob/main/LICENSE | opened 2026-12-25
  - Meta, Muse Spark Open 816B-A42B (licence shown on the model page) | https://huggingface.co/meta-models/Muse-Spark-Open-816B-A42B | 2026-10-15
  - Meta, Llama 4 Community License | https://huggingface.co/meta-llama/Llama-4-Scout-17B-16E-Instruct/blob/main/LICENSE | 2025-04-05
  - Mistral, Mistral Large 4 LICENSE | https://huggingface.co/mistralai/Mistral-Large-4-1T-A52B/blob/main/LICENSE | opened 2026-12-25
  - Moonshot AI, Kimi K3.1-Pro LICENSE | https://huggingface.co/moonshotai/Kimi-K3.1-Pro/blob/main/LICENSE | opened 2026-12-25
  - PhonePe, Engineering Agent Hub | https://tech.phonepe.com/engineering-agent-hub-how-phonepe-built-a-production-grade-internal-ai-platform/ | 2026-07-07
  - Mercari, Fine-Tuning an LLM to Extract Dynamically Specified Attributes | https://engineering.mercari.com/en/blog/entry/20240913-fine-tuning-an-llm-to-extract-dynamically-specified-attributes | 2024-09-13
---

People talk about base models, chat models and reasoning models as if they were three different machines. They are one machine: a program that predicts the next piece of text. What differs is what it was trained on last, and the exact text that is wrapped around your words before it reads them. In this lesson you send one prompt to two real models in your browser, read the raw text each one receives, and then write the wrapper yourself.

## Predict

<predict-q id="p-base" kind="choice">

A **base model** has had one kind of training only: read a huge pile of text and learn to continue it. You send a small one exactly this text, and nothing else:

`What is the capital of France?`

What comes back?

- `Paris.`
- <span data-correct>More text that carries on from the question. It may never say Paris</span>
- An error, because a base model cannot take questions

<div slot="reveal">

**More text.** On our run, a real base model with 135 million [[weights]] (SmolLM2-135M) wrote this:

```
The capital of France is the capital of the country. The capital is the capital of the country.

What is the capital of the
```

It did not answer and it did not stop. This is the start of what it wrote: our limit of 40 tokens cut it off. A base model continues text, and a page with one quiz question on it often has another.

Its sibling, trained a little further and sent the same words inside a wrapper, wrote `The capital of France is Paris.` and stopped. You are about to run both.

</div>
</predict-q>

## Play

Two models run in your browser here. **Base** is SmolLM2-135M. **Chat** is SmolLM2-135M-Instruct: the same model, trained further on conversations.

Press **Load both models**: about 240 MB on a first visit. On mobile data, press **Show a recording** instead, and you see what we got on 25 December 2026, labelled as a recording.

<kinds-play id="kp" prompt="What is the capital of France?"></kinds-play>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 190" role="img" aria-label="A common mistake, crossed out: a chat model is a different machine. The right version: the same machine, plus chat training, plus a wrapper around your words.">
  <text x="12" y="34" font-size="19">a chat model is a</text>
  <text x="12" y="58" font-size="19">different machine</text>
  <path class="ink no" d="M6 40 L196 22 M6 62 L196 46"/>
  <text x="206" y="48" font-size="16" class="soft">no</text>
  <path class="ink" d="M40 72 L40 96 M33 88 L40 98 L47 88"/>
  <text x="12" y="124" font-size="19">same machine</text>
  <text x="12" y="148" font-size="19">+ chat training</text>
  <text x="12" y="172" font-size="19">+ a wrapper</text>
  <path class="ink hl" d="M10 180 Q70 186 136 178"/>
</svg>
</figure>

Two things to do, in this order:

1. Press **Send to both**. Under each model, read **The model received** before the reply. The base model received your 7 tokens. The chat model received 37: your words inside text you never typed. (`↵` marks a new line.)
2. Read the last line the chat model received: `<|im_start|>assistant`. Nobody has replied yet. Why does the text end there?

Both models take the likeliest token at every step, so on one device a prompt gives the same reply each time. They are tiny, and the chat one is polite and often wrong. Watch what each *does* with the prompt, not whether it is right.

Now the same journey slowly, with a third kind of model added. The player uses the prompt in the box above.

<flow-player flow="three-lanes" input-from="#kp" title="One prompt, three kinds of model"></flow-player>

## The idea

### One machine, trained three ways

<catch-up id="next-token-prediction">

In this lesson: all three kinds of model do only this. After `What is the capital of France?` the base model gave a new line about 58% and ` What` about 2%. It was getting ready to write more of the page.

</catch-up>

Every model here is first trained on a huge pile of plain text, to continue it. What comes out is a [[base model|base-model]].

A [[chat model|chat-model]] is that base model after more training ([[fine-tuning]]) on conversations. Each one is laid out as a single text in a fixed format: a marker, who is speaking, what they said, an end marker. After enough of these, the likeliest thing to follow "marker, `assistant`" is a helpful reply and then the end marker.

A [[reasoning model|reasoning-model]] is a chat model whose training also taught it to write its working first, then a marker that closes the working, then the answer. The working is ordinary tokens, written one at a time. They are called [[reasoning tokens|reasoning-tokens]], or thinking tokens.

<figure class="hand-note">
<svg viewBox="0 0 460 250" role="img" aria-label="Three lanes. Base: your text goes in as it is, and more text comes out. Chat: your text goes in wrapped in markers, and an answer comes out, then an end marker. Reasoning: your text goes in wrapped, and thinking comes out first, then the answer, then an end marker. The machine in the middle is the same in all three lanes.">
  <text x="10" y="24" font-size="16" class="soft">goes in</text>
  <text x="330" y="24" font-size="16" class="soft">comes out</text>
  <text x="10" y="62" font-size="19">base</text>
  <text x="96" y="62" font-size="18">your text</text>
  <text x="330" y="62" font-size="18">more text …</text>
  <text x="10" y="132" font-size="19">chat</text>
  <path class="ink" d="M90 108 h118 v38 h-118 Z"/>
  <text x="100" y="132" font-size="18">[ your text ]</text>
  <text x="330" y="132" font-size="18">answer ■</text>
  <text x="10" y="202" font-size="19">reasoning</text>
  <path class="ink" d="M106 178 h118 v38 h-118 Z"/>
  <text x="116" y="202" font-size="18">[ your text ]</text>
  <text x="318" y="194" font-size="17">thinking,</text>
  <text x="318" y="216" font-size="17">then answer ■</text>
  <path class="ink hl" d="M246 40 h56 v190 h-56 Z"/>
  <text x="252" y="128" font-size="15">the same</text>
  <text x="252" y="146" font-size="15">machine</text>
  <text x="10" y="244" font-size="15" class="soft">[ ] = the wrapper   ■ = the end marker, which stops the loop</text>
</svg>
</figure>

<catch-up id="training-vs-inference">

In this lesson: "chat" and "reasoning" are made by more training, which changes the weights once. After that, the model is only used. Nothing switches kind while you talk to it.

</catch-up>

### The wrapper

Training is half of it. The other half is plain code, run on every request. Your app sends a list of messages, and a recipe called a [[chat template|chat-template]] turns the list into one text, in the format the model saw in training. For the chat model above, this is the entire input:

```
<|im_start|>system
You are a helpful AI assistant named SmolLM, trained by Hugging Face<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
```

<catch-up id="messages-list">

In this lesson: the list has one message, `{"role": "user", "content": "What is the capital of France?"}`. The template wrote it as the fourth and fifth lines above, and added the rest.

</catch-up>

`<|im_start|>` and `<|im_end|>` are [[special tokens|special-token]]: single tokens that mark where a message starts and ends. The first two lines are a default system prompt (standing instructions for the model), which this template adds when you send none. The last line opens the assistant's turn and stops there. It is called the [[generation prompt|generation-prompt]].

<predict-q id="p-stop" kind="choice">

The chat model wrote `The capital of France is Paris.` and then nothing more. What made it stop?

- The API counted one sentence and cut it off
- <span data-correct>The model's next token was `<|im_end|>`, and the code running it stops there</span>
- A chat model can only write one sentence

<div slot="reveal">

**It wrote the end marker itself.** In its training every reply ends with `<|im_end|>`, so after a complete answer that token is the likeliest one, and the loop that runs the model stops when it appears.

So a chat model continues text, as a base model does. The text it continues is a conversation in which an assistant is about to speak.

</div>
</predict-q>

### What reasoning tokens cost

Here is a real reasoning model answering `A shop sells pens at 3 for $2. How much do 12 pens cost?` This is a recording: Qwen3-0.6B, an open model, run in a browser on 25 December 2026, always taking the likeliest token ("greedy decoding").

```
<think>
Okay, so there's this shop that sells pens for $2 for 3 pens. […]
12 divided by 3 is 4, so 4 times 2 is $8. […] So, I think that's correct.
</think>

To find the cost of 12 pens at a 3-for-$2 ratio: […]
**Answer:** The cost of 12 pens is $8.<|im_end|>
```

The model wrote 477 tokens. 389 of them are the block between `<think>` and `</think>`, and 88 are the answer.

Do not copy that setting. Qwen's [model card](https://huggingface.co/Qwen/Qwen3-0.6B) says of thinking mode: "DO NOT use greedy decoding, as it can lead to performance degradation and endless repetitions." It advises some randomness instead (temperature 0.6, top-p 0.95, top-k 20). We used greedy so that the recording is one fixed run, and this run did not loop.

<predict-q id="p-think" kind="number" answer="372" accept="372">

We asked the same model the same question with thinking switched off. It wrote 105 tokens, all answer, and also said $8. With thinking on it wrote 477.

You pay for every token a model writes. How many **more** tokens do you pay for with thinking on?

<div slot="reveal">

**372 more**: 477 against 105, which is 4.5 times the output for the same $8. The thinking run also took several times longer on our laptop.

So thinking costs twice. **Money:** thinking tokens are billed at the output price, whether or not you are shown them. **Time:** they are written before the first word of the answer.

Here they bought nothing, because the question was easy. On a hard problem the working is where mistakes get caught.

</div>
</predict-q>

### Open and closed

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 232" role="img" aria-label="A common mistake, crossed out: open weights equals open source. Below it, three steps. Closed: you rent it through an API. Open weights: you hold the file, and its licence sets the rules. Open source: you hold the file and also the recipe that made it.">
  <text x="12" y="30" font-size="18">open weights = open source</text>
  <path class="ink no" d="M6 26 L262 18"/>
  <text x="268" y="30" font-size="15" class="soft">no</text>
  <text x="12" y="76" font-size="18">closed</text>
  <text x="120" y="76" font-size="16" class="soft">you rent it</text>
  <text x="12" y="126" font-size="18">open weights</text>
  <text x="150" y="118" font-size="16" class="soft">you hold the file.</text>
  <text x="150" y="138" font-size="16" class="soft">read the licence</text>
  <text x="12" y="188" font-size="18">open source</text>
  <text x="150" y="180" font-size="16" class="soft">the file AND</text>
  <text x="150" y="200" font-size="16" class="soft">the recipe</text>
  <path class="ink hl" d="M10 196 Q60 202 122 194"/>
  <path class="ink" d="M130 60 v150"/>
</svg>
</figure>

The other way to sort models is by what you are allowed to hold.

- **Closed.** You get an API. The company picks the template, the price and the day the model is switched off.
- **[[Open weights|open-weights]].** You get the file of weights. You can run it yourself, read its template and fine-tune it, within its licence. Some licences restrict commercial use.
- **[[Open source|open-source-ai]].** The weights, the training code, and a description of the data good enough to rebuild an equivalent, under terms that allow any use.

Most models called "open" are open weights. The file is like a compiled binary: you can run and patch it, but not rebuild it from source. The comparison stops at fine-tuning: you can keep training a weights file.

Claude, Gemini and OpenAI's GPT-6 models are closed. Both models in Play are open weights under the Apache 2.0 licence, which is why this page may hand them to your browser.

## Code along

Three short steps. Fill the gaps marked `____` and press **Run**. A check tells you what it saw, and **Hint** helps.

You write the wrapper and the un-wrapper for Qwen3, the reasoning model in the recording.

### Step 1: the wrapper

Qwen3's template writes each message as: start marker, role, new line, content, end marker, new line. Then it opens the assistant's turn. It adds no default system prompt.

<py-cell id="s1-render" title="Step 1 · a chat template by hand">
<script type="text/x-python" data-part="starter">
def render(messages, add_generation_prompt=True):
    text = ""
    for m in messages:
        text += "<|im_start|>" + ____ + "\n" + ____ + "<|im_end|>\n"     # the role, then the content
    if add_generation_prompt:
        text += ____            # open the assistant's turn and stop there
    return text

prompt = "What is the capital of France?"
print("A base model receives:")
print(prompt)
print()
print("A chat model receives:")
print(render([{"role": "user", "content": prompt}]))
</script>
<script type="text/x-python" data-part="solution">
def render(messages, add_generation_prompt=True):
    text = ""
    for m in messages:
        text += "<|im_start|>" + m["role"] + "\n" + m["content"] + "<|im_end|>\n"     # the role, then the content
    if add_generation_prompt:
        text += "<|im_start|>assistant\n"            # open the assistant's turn and stop there
    return text

prompt = "What is the capital of France?"
print("A base model receives:")
print(prompt)
print()
print("A chat model receives:")
print(render([{"role": "user", "content": prompt}]))
</script>
<script type="text/x-python" data-part="check">
_two = [{"role": "system", "content": "Be brief."}, {"role": "user", "content": "Hi"}]
_closed = render(_two, add_generation_prompt=False)
assert isinstance(_closed, str), "render should return one string."
assert "<|im_start|>user\nHi<|im_end|>\n" in _closed, f"A user message should come out as <|im_start|>user, new line, Hi, <|im_end|>, new line. You produced {_closed!r}. The first gap is the role, m[\"role\"], and the second is the content, m[\"content\"]."
assert _closed == "<|im_start|>system\nBe brief.<|im_end|>\n<|im_start|>user\nHi<|im_end|>\n", f"With add_generation_prompt=False the text should be the two messages and nothing more. You produced {_closed!r}."
_open = render(_two)
assert not _open.endswith("<|im_end|>\n"), f"The text should end with an OPEN assistant turn. Yours ends with {_open[-34:]!r}. Do not write <|im_end|> after assistant: the model writes the reply and the end marker itself."
assert _open.endswith("<|im_start|>assistant\n"), f"When a reply is wanted, the text should end with <|im_start|>assistant and a new line. Yours ends with {_open[-34:]!r}. Check both the start marker and the new line."
assert _open == _closed + "<|im_start|>assistant\n", f"Not quite. You produced {_open!r}."
</script>
<div data-hint>Each message is a Python dict, so write <code>m["role"]</code>, not <code>m.role</code>. The text is <code>m["content"]</code>.</div>
<div data-hint>The last gap is a string: the start marker, the word <code>assistant</code>, and a new line. No content and no end marker: <code>"&lt;|im_start|&gt;assistant\n"</code>.</div>
</py-cell>

The base model's input is your 30 characters. The chat model's has 50 more around them. Those 50 are the visible difference between "continue this" and "answer this".

### Step 2: the un-wrapper

A reasoning model returns one text: thinking, a closing marker, the answer, an end marker. Something must cut it up before a user sees it. With an open model, that is you. The rule: everything before the last `</think>` is thinking, and everything after it is the answer.

`RAW` is the full recording, already loaded.

<py-cell id="s2-split" title="Step 2 · split thinking from answer">
<script type="text/x-python" data-part="setup">
RAW = (
    "<think>\nOkay, so there's this shop that sells pens for $2 for 3 pens. The question is asking how much 12 pens cost. "
    "Hmm, let me think about how to approach this.\n\nFirst, maybe I should figure out the cost of one pen first. "
    "If 3 pens cost $2, then one pen would cost $2 divided by 3. Let me write that down: 2 divided by 3. "
    "That would be approximately $0.6667 each. But maybe I should keep it as a fraction for exactness.\n\n"
    "So, if 3 pens cost $2, then the price per pen is $2/3. Then, for 12 pens, I need to multiply that rate by 12. "
    "So, 12 times (2/3). Let me calculate that. 12 divided by 3 is 4, so 4 times 2 is $8. So, 12 pens would cost $8. "
    "Let me check that again to make sure.\n\nAlternatively, maybe I can think in terms of units. "
    "If 3 pens cost $2, then per 1 pen, it's $2/3. So, for 12 pens, it's 12 times $2/3. "
    "Which is the same as 12*(2/3) = (12*2)/3 = 24/3 = 8. Yep, same answer. So, that seems right.\n\n"
    "Wait, another way: 3 pens cost $2. So, 3 pens = $2. So, 12 pens would be 12 divided by 3 times $2. "
    "Which is 4 times $2, which is $8. Yep, same result. So, regardless of the method, it seems like the answer is $8. "
    "So, I think that's correct.\n</think>\n\n"
    "To find the cost of 12 pens at a 3-for-$2 ratio:\n\n1. Calculate the cost per pen:  \n"
    "   $2 (total for 3 pens) ÷ 3 = $2/3 per pen.\n\n2. Multiply by 12 pens:  \n   $2/3 × 12 = $8.\n\n"
    "**Answer:** The cost of 12 pens is $8.<|im_end|>"
)
</script>
<script type="text/x-python" data-part="starter">
def split_reply(raw):
    raw = raw.replace("<|im_end|>", "")              # the end marker is not part of the answer
    if "</think>" not in raw:
        return "", raw.strip("\n")                   # no thinking block: it is all answer
    before, _, after = raw.rpartition(____)          # cut once, at the LAST closing marker
    thinking = before.replace(____, "").strip("\n")  # drop the opening marker
    answer = after.strip("\n")
    return thinking, answer

thinking, answer = split_reply(RAW)
print("THINKING:", len(thinking), "characters. It starts:", thinking[:58])
print("ANSWER:")
print(answer)
</script>
<script type="text/x-python" data-part="solution">
def split_reply(raw):
    raw = raw.replace("<|im_end|>", "")              # the end marker is not part of the answer
    if "</think>" not in raw:
        return "", raw.strip("\n")                   # no thinking block: it is all answer
    before, _, after = raw.rpartition("</think>")    # cut once, at the LAST closing marker
    thinking = before.replace("<think>", "").strip("\n")  # drop the opening marker
    answer = after.strip("\n")
    return thinking, answer

thinking, answer = split_reply(RAW)
print("THINKING:", len(thinking), "characters. It starts:", thinking[:58])
print("ANSWER:")
print(answer)
</script>
<script type="text/x-python" data-part="check">
_t, _a = split_reply("<think>\nTwo plus two.\n</think>\n\nFour.<|im_end|>")
assert "</think>" not in _a and "<think>" not in _a, f"The answer still has a marker in it: {_a!r}. Cut at the closing marker, \"</think>\"."
assert _a == "Four.", f"For '<think>\\nTwo plus two.\\n</think>\\n\\nFour.<|im_end|>' the answer should be 'Four.'. You returned {_a!r}. Did you cut at \"<think>\" instead of \"</think>\"?"
assert "<think>" not in _t, f"The thinking still starts with its opening marker: {_t!r}. The second gap is \"<think>\"."
assert _t == "Two plus two.", f"The thinking should be 'Two plus two.'. You returned {_t!r}."
assert split_reply("Paris.<|im_end|>") == ("", "Paris."), "A reply with no thinking block should come back as ('', 'Paris.')."
assert split_reply("<think>\n\n</think>\n\nParis.<|im_end|>") == ("", "Paris."), "An empty thinking block should give empty thinking and the answer 'Paris.'."
assert answer.endswith("The cost of 12 pens is $8.") and answer.startswith("To find"), f"On the recording, the answer should start 'To find the cost' and end 'is $8.'. Yours is {answer[:40]!r} … {answer[-30:]!r}."
assert thinking.startswith("Okay, so") and thinking.endswith("that's correct."), "On the recording, the thinking should start 'Okay, so' and end \"that's correct.\""
</script>
<div data-hint><code>s.rpartition(x)</code> cuts <code>s</code> at the last <code>x</code> and gives back three parts: before, <code>x</code>, after. The first gap is the marker that <em>closes</em> the thinking: <code>"&lt;/think&gt;"</code>, with the slash.</div>
<div data-hint>The second gap is the marker that opens it: <code>"&lt;think&gt;"</code>.</div>
</py-cell>

A chat app shows `answer` and hides or folds `thinking`. The model wrote both in one go, and both are on the bill.

### Step 3: the bill

Models charge per token. Prices are in dollars per million tokens: one price for input (what you send), a higher one for output (what the model writes). Thinking is billed as output.

The numbers below are Anthropic's own worked example: a 2,000-token prompt, 3,000 tokens of thinking and a 500-token answer, at $4 and $20 per million tokens (the list price of Claude Opus 5.6 on 25 December 2026).

<py-cell id="s3-bill" title="Step 3 · with and without thinking">
<script type="text/x-python" data-part="starter">
def bill(input_tokens, thinking_tokens, answer_tokens, in_price=4, out_price=20):
    output_tokens = ____                  # everything the model wrote
    return (input_tokens * in_price + output_tokens * out_price) / 1_000_000

with_thinking = bill(2_000, 3_000, 500)
without = bill(2_000, 0, 500)

print(f"with thinking:    ${with_thinking:.3f}")
print(f"without thinking: ${without:.3f}")
print(f"ratio: {with_thinking / without:.1f} times")
</script>
<script type="text/x-python" data-part="solution">
def bill(input_tokens, thinking_tokens, answer_tokens, in_price=4, out_price=20):
    output_tokens = thinking_tokens + answer_tokens                  # everything the model wrote
    return (input_tokens * in_price + output_tokens * out_price) / 1_000_000

with_thinking = bill(2_000, 3_000, 500)
without = bill(2_000, 0, 500)

print(f"with thinking:    ${with_thinking:.3f}")
print(f"without thinking: ${without:.3f}")
print(f"ratio: {with_thinking / without:.1f} times")
</script>
<script type="text/x-python" data-part="check">
_w, _n = bill(2_000, 3_000, 500), bill(2_000, 0, 500)
assert isinstance(_w, (int, float)), "bill should return a number of dollars."
assert _n < 0.018 + 1e-9, f"Without thinking the bill should be $0.018 and you got ${_n:.4f}, which is too much. Only what the model WRITES is output: thinking_tokens + answer_tokens. The input is already priced on the same line."
assert abs(_n - 0.018) < 1e-9, f"Without thinking the bill is 2,000 × $4 + 500 × $20 per million = $0.018. You got ${_n:.4f}. output_tokens should still include the answer."
assert abs(_w - 0.018) > 1e-9, "Your bill is the same with and without thinking, so the 3,000 thinking tokens were free. They are not: output_tokens is thinking_tokens + answer_tokens."
assert abs(_w - 0.030) > 1e-9, "You got $0.030. That prices thinking at the input rate. Thinking is text the model WRITES, so it is billed as output: add thinking_tokens to output_tokens."
assert abs(_w - 0.078) < 1e-9, f"With thinking the bill should be 2,000 × $4 + 3,500 × $20 per million = $0.078. You got ${_w:.4f}."
assert abs(bill(28, 389, 88, 1, 1) * 1_000_000 - 505) < 1e-6, "bill should work for any numbers: 28 in, 389 thinking and 88 answer at $1 and $1 is 505 millionths of a dollar."
</script>
<div data-hint>The model wrote two things. Both are output.</div>
<div data-hint><code>thinking_tokens + answer_tokens</code></div>
</py-cell>

$0.078 against $0.018: 4.3 times the price for the same 500 tokens on screen. So a model's cost per answer cannot be read off its price list. It depends on how much the model thinks about *your* questions.

## Break it

<break-it id="b1">

**Experiment 1: one half without the other.** A chat model is training plus a wrapper. Take each away in turn. The box has two switches: which model, and whether the template is used.

<predict-q id="b1-p" kind="choice">

You send `What is the capital of France?` to the **chat** model with the template switched **off**, so it receives your seven tokens and nothing else. What does it write?

- `The capital of France is Paris.`, as before
- <span data-correct>Almost nothing: it ends the message at once</span>
- A long continuation, like the base model

</predict-q>

Run it. Then flip both switches: the **base** model **with** the template.

<kinds-play id="kp-swap" mode="swap" prompt="What is the capital of France?"></kinds-play>

<div slot="why">

**The chat model wrote one token, `<|im_end|>`, and stopped.** It gave that token about 93%. Nothing in the input opened an assistant turn, so no answer was due.

**The base model with the template wrote junk**: more quiz questions, with scraps such as `assistant` and stray words between them. The markers are in its vocabulary, but its reply shows it does not use them as the chat model does. It never wrote the end marker, so it ran to our limit.

A template alone does not make a model chat, and chat training does not work without its template. If you run an open model yourself and its replies are empty, rambling or full of stray markers, check the template first. A hosted API applies the right one for you.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a limit that eats the answer.** APIs let you cap the output, to cap the bill. The cap counts thinking too. The recording had 389 tokens of thinking and an 88-token answer. We ran it again with a cap of 400.

<predict-q id="b2-p" kind="number" answer="11" accept="11|eleven">

How many tokens of the 88-token answer arrived?

</predict-q>

<py-cell id="b2-cell">
<script type="text/x-python" data-part="starter">
def try_caps(thinking, answer, caps):
    for cap in caps:
        left = cap - thinking             # the thinking is written first
        seen = max(0, min(answer, left))
        paid = min(cap, thinking + answer)
        print(f"  cap {cap}: you pay for {paid} output tokens and see {seen} of the {answer} answer tokens")

print("The recording: 389 thinking tokens, then an 88-token answer")
try_caps(389, 88, [800, 400, 300])
print("A hard problem: 3,000 thinking tokens, then a 500-token answer")
try_caps(3000, 500, [4000, 1024])       # change 1024 to your own cap and run again
</script>
</py-cell>

<div slot="why">

**11.** At a cap of 400 we really got the whole thinking block and then `To find the cost of 12 pens at`. At 300 you would pay for 300 tokens and see nothing.

The hard problem is worse. At a cap of 1,024 you pay for 1,024 output tokens and get an empty answer. OpenAI's guide warns: "you could incur costs for input and reasoning tokens without receiving a visible response."

When a reasoning model returns an empty or cut-off answer, check why it stopped before you touch your prompt. If it hit the limit, raise the limit or lower the effort.

</div>
</break-it>

## In real models

What you built is how the Claude, GPT, Gemini and open-weight families below work, as far as their documentation shows. These parts are unlikely to change.

- **One sequence in, one sequence out.** A chat model is a base model after more training, fed through a template. Hugging Face's documentation: "All causal LMs, whether chat-trained or not, continue a sequence of tokens." Each family has its own markers, and using another family's gives, in the same documentation's words, "drastically worse performance".
- **Thinking is output.** Every vendor in the box below bills reasoning tokens at the output price and counts them against the output limit.
- **You rarely see the raw thinking of a closed model.** You get a summary, or nothing, and a count in `usage`. With open weights you see every token, as you did in step 2.
- **"Open" is a licence question.** Two models with downloadable weights can differ completely in what you may build on them.

<right-now checked="2026-12-25">

**Which current models reason, and how you control it**

| | Claude (Anthropic) | GPT (OpenAI) | Gemini (Google) |
|---|---|---|---|
| Current models | Fable 5.2, Opus 5.6, Sonnet 5.6, Haiku 5.5 | `gpt-6.3-astra`, `gpt-6.2-sol`, `gpt-6.1-terra`, `gpt-6-luna` | `gemini-4-carbon`, `gemini-4-neon`, `gemini-helium`, `gemini-4-hydrogen` and older Flash models |
| Do they reason? | Yes, by default. The models page lists thinking as "Adaptive (always on)" for Fable 5.2, Opus 5.6 and Sonnet 5.6, and "Adaptive" for Haiku 5.5 | Yes. The guide recommends `gpt-6.3-astra`, `gpt-6.1-terra` and `gpt-6-luna` for "reasoning workloads". `gpt-6.3-astra` "defaults to medium" when you set no effort, and the `gpt-6.1-terra` and `gpt-6-luna` pages also say medium | Yes. Every Gemini 4 and 3.x model in the thinking page's table is "On" |
| The control | `effort`: `low`, `medium`, `high`, `xhigh`, `max`. The model then decides for each request "whether to think and for how long" | `reasoning.effort`: values "can include none, minimal, low, medium, high, xhigh, and max", depending on the model | `thinking_level`: `minimal`, `low`, `medium`, `high`, `xhigh`, depending on the model |
| Can you turn it off? | Not on Fable 5.2, Opus 5.6 or Sonnet 5.6: `thinking: {"type": "disabled"}` returns a 400 error. On Haiku 5.5 you can, at `high` effort or lower | Only where the model accepts `none`: `gpt-6.1-terra` and `gpt-6-luna` do. The flagship `gpt-6.3-astra` offers `low` to `max` only, and "GPT-6.2 Astra and GPT-6.2 Sol reject requests that set reasoning.effort … to none" | No "off" level is listed. `minimal` is described as "Near-off thinking" and only some models have it |
| A fixed token budget? | No. A manual budget "is deprecated on Claude Opus 4.6 and Claude Sonnet 4.6 and not accepted on later models" | Only a cap on all output, `max_output_tokens` | Only a cap on all output, `max_output_tokens` |
| How it is billed | "Thinking has no separate price. The tokens that Claude uses to think are billed as output tokens, whether or not the response shows them." | "they still occupy space in the model's context window and are billed as output tokens" | The price list reads "Output price (including thinking tokens)" |
| What you see | By default nothing: the thinking block comes back empty. Ask for `display: "summarized"` to get a summary. "A block holds a summary or no text, never the raw thinking." | "we don't expose the raw reasoning tokens emitted by the model". A summary is available if you opt in | "By default, only the final output is returned." Summaries can be switched on |
| Where the count is | `usage.output_tokens_details.thinking_tokens` | `usage.output_tokens_details.reasoning_tokens` | `usage.total_thought_tokens` |

All of this table is from the three companies' documentation. <claim-tag kind="documented"></claim-tag>

Anthropic's page gives a feel for the sizes: "In one test at the default effort, a question about a capital city took 0–6 thinking tokens. A pricing problem with two options took 90–163." <claim-tag kind="documented"></claim-tag>

Do the closed models wrap thinking in markers the way Qwen3 does? The APIs return thinking as a separate block or item, not as text with markers, and none of the three publishes its template or its markers. <claim-tag kind="not-public"></claim-tag> Our reading is that a split like your step 2 happens on their servers, because a model writes one sequence. <claim-tag kind="inferred"></claim-tag>

**Can you still call a base model through an API?**

- OpenAI: no. Its last text-completion models are gone: "gpt-3.5-turbo-instruct, babbage-002, and davinci-002 were shut down on September 28, 2026." <claim-tag kind="documented"></claim-tag>
- Anthropic and Google: the current model lists hold no base model. Neither documentation offers a base version of Claude or Gemini. <claim-tag kind="documented"></claim-tag> Whether such versions exist internally is not stated. <claim-tag kind="not-public"></claim-tag>
- Open weights: yes, as files. SmolLM2-135M is one, and Google publishes Gemma 4 "in both pre-trained and instruction-tuned variants". Running one yourself is the sure way to use a base model today.

**Open-weight families and what their licences allow**

We read each licence text. This is a summary for engineers, not legal advice.

| Family (a current model) | Licence | In practice |
|---|---|---|
| Qwen (Qwen4-35B-A3B), OpenAI gpt-oss (gpt-oss-20b), Google Gemma 4, Meta Muse Glimmer 1.5 | Apache 2.0 | Use, change, fine-tune, sell and host it. Keep the licence and notices. Includes a patent grant. gpt-oss and Muse Glimmer also come with a usage policy |
| DeepSeek (V4.1-Flash) | MIT | The same copyright freedoms in fewer words, with no patent clause. Keep the copyright notice |
| Mistral (Large 4) | "Mistral Ecosystem Open-Weight License", "a modified version of the MIT license" | Free for most. If your company or an affiliate runs a "Model as a Service" business (selling others access to models), you need a separate commercial licence before any commercial use. Internal use, and use through Mistral's own products, are exempt |
| Moonshot (Kimi K3.1-Pro) | "Kimi K3.1-Pro License" | The same idea with a threshold: an agreement before any commercial use, if you run such a business and group revenue is over 20 million US dollars in 12 months. Very large products must display the model's name |
| Meta (Muse Spark Open) | "Muse Model License", gated download | A usage policy applies, and products must display "Built with Muse Spark Open". If your company's total revenue is over 20 million US dollars in 12 months, offering it as model access needs an agreement with Meta first |
| Meta (Llama 4, April 2025) | "Llama 4 Community License" | An acceptable-use policy, and "Built with Llama" must be displayed. A company that had more than 700 million monthly users when Llama 4 came out must ask Meta for a licence. For the multimodal Llama 4 models (Scout is one), the policy says the rights "are not being granted to you if you are an individual domiciled in, or a company with a principal place of business in, the European Union". End users of products are exempt |

We found no released training set for any of these. The Open Source Initiative's definition asks for the parameters, the code and "sufficiently detailed information about the data", so we call them open weights. The OSI does not review individual models, and we have not checked each one against every part of the definition.

Sources: [Anthropic: Models overview](https://platform.claude.com/docs/en/models/overview) · [Thinking](https://platform.claude.com/docs/en/build-with-claude/thinking) · [Thinking pricing](https://platform.claude.com/docs/en/build-with-claude/thinking/pricing) · [Adaptive thinking](https://platform.claude.com/docs/en/build-with-claude/thinking/adaptive) · [Thinking configuration](https://platform.claude.com/docs/en/build-with-claude/thinking/reference/configuration) · [Effort](https://platform.claude.com/docs/en/build-with-claude/effort) · [OpenAI: Reasoning models](https://developers.openai.com/api/docs/guides/reasoning) · [Completions API](https://developers.openai.com/api/docs/guides/completions) · [Models](https://developers.openai.com/api/docs/models) · [Google: Thinking](https://aistudio.google.com/docs/thinking) · [Models](https://aistudio.google.com/docs/models) · [Gemini pricing](https://aistudio.google.com/docs/pricing) · [OSI: Open Source AI Definition 1.0](https://opensource.org/ai/open-source-ai-definition) · licence files: [Qwen4](https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/main/LICENSE), [gpt-oss](https://huggingface.co/openai/gpt-oss-20b/blob/main/LICENSE), [Gemma 4](https://ai.google.dev/gemma/docs/gemma_4_license), [Muse Glimmer](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B/blob/main/LICENSE) and its [usage policy](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B/blob/main/USAGE_POLICY.md), [DeepSeek](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214/blob/main/LICENSE), [Mistral](https://huggingface.co/mistralai/Mistral-Large-4-1T-A52B/blob/main/LICENSE), [Kimi](https://huggingface.co/moonshotai/Kimi-K3.1-Pro/blob/main/LICENSE), [Muse Spark Open](https://huggingface.co/meta-models/Muse-Spark-Open-816B-A42B), [Llama 4](https://huggingface.co/meta-llama/Llama-4-Scout-17B-16E-Instruct/blob/main/LICENSE) and its [use policy](https://github.com/meta-llama/llama-models/blob/main/models/llama4/USE_POLICY.md) · [OSI FAQ](https://opensource.org/ai/faq)

</right-now>

Two companies wrote down how they chose between open and closed models. Read the first problem and decide what you would do before you open it.

<wild-card id="phonepe-open-and-frontier" ask></wild-card>

<wild-card id="mercari-small-open-model"></wild-card>

**What to do with this as an engineer**

1. Before you compare two models on price, find out how much each one thinks on your own requests. Read the thinking count in `usage` on a sample of real traffic.
2. Set the output limit with thinking in mind, and handle "stopped at the limit" as its own case in code.
3. If you run an open model, use the template shipped with it, and print the final text once to check it. A wrong template fails quietly.
4. Read the licence file itself before you build on open weights. Look for three things: commercial use, selling access to the model, and a duty to display a name.
5. A closed model can be changed or switched off on the vendor's schedule. If that matters, note the retirement date when you choose it.

## Go deeper

### How the three kinds are made

All three start the same way. **Pretraining** shows the model a very large amount of text and asks it, token after token, to predict the next one. Nothing in that text is marked as a question or an answer. The result is a base model. The SmolLM2 card says the 135M model "was trained on 2 trillion tokens".

**Chat tuning** comes next. The same card: "We developed the instruct version through supervised fine-tuning (SFT) using a combination of public datasets and our own curated datasets. We then applied Direct Preference Optimization (DPO)". Supervised fine-tuning means more next-token training, on conversations written out with the template. Preference optimisation shows the model pairs of replies, one judged better, and moves it towards the better kind. You build both later: [Supervised fine-tuning](#/l/5-training/sft) and [DPO](#/l/6-post-training/dpo).

The card gives one score you can compare. On a test of general knowledge by filling in blanks (MMLU cloze), a base version (the card's `SmolLM2-135M-8k`) scores 31.5 and the chat version 29.3. On this test, chat tuning did not add knowledge. It changed what the model does with it. The card also gives the chat version 29.9 on a test of following instructions (IFEval), with no base score to compare it with.

**Reasoning training** is the third stage, and the least published. [DeepSeek's R1 paper](https://arxiv.org/abs/2501.12948), for example, trains the model with rewards for reaching a correct final answer (and for keeping to the thinking format), so that it learns to use the thinking block in whatever way raises that score. [Reasoning models](#/l/6-post-training/reasoning-models) covers it. One sign that thinking is a trained habit and not a mode: the DeepSeek-R1 card warns that the model sometimes writes an empty thinking block, and recommends "enforcing the model to initiate its response with `<think>\n`". That is a prefill: text placed at the start of the model's turn so that it continues from there.

A base model is not "worse". It is the only one of the three that will continue any text in any voice, which is why people who build chat models start from one.

### The same template, in the form it ships in

The template is a small program in a language called Jinja, stored in the model's `tokenizer_config.json`. This is the end of Qwen3's. Its first two lines are the last gap of your step 1, and the rest is the next exercise:

```
{%- if add_generation_prompt %}
    {{- '<|im_start|>assistant\n' }}
    {%- if enable_thinking is defined and enable_thinking is false %}
        {{- '<think>\n\n</think>\n\n' }}
    {%- endif %}
{%- endif %}
```

And this is the part that handles an assistant message from earlier in the chat:

```
{%- if '</think>' in content %}
    {%- set reasoning_content = content.split('</think>')[0].rstrip('\n').split('<think>')[-1].lstrip('\n') %}
    {%- set content = content.split('</think>')[-1].lstrip('\n') %}
{%- endif %}
```

That is your `split_reply` from step 2, inside the template. It is there because of a rule on the model card: "the historical model output should only include the final output part and does not need to include the thinking content." Thinking from before your latest question is cut out of the history before the next request.

### Exercise: the thinking switch is text

Qwen3 thinks by default, and its template takes a setting, `enable_thinking`. How can a setting reach a model that only reads text? Guess, then read the comment in the cell. It uses your `render` from step 1.

<py-cell id="d0-switch" title="Exercise · thinking off is more text" needs="s1-render">
<script type="text/x-python" data-part="starter">
def render_qwen(messages, enable_thinking=True):
    text = render(messages)                 # your function from step 1
    if not enable_thinking:
        # The template writes an EMPTY thinking block for the model:
        # <think>, two new lines, </think>, two new lines.
        text += ____
    return text

question = [{"role": "user", "content": "A shop sells pens at 3 for $2. How much do 12 pens cost?"}]
print(render_qwen(question, enable_thinking=False))
print("characters added:", len(render_qwen(question, enable_thinking=False)) - len(render_qwen(question)))
</script>
<script type="text/x-python" data-part="solution">
def render_qwen(messages, enable_thinking=True):
    text = render(messages)                 # your function from step 1
    if not enable_thinking:
        # The template writes an EMPTY thinking block for the model:
        # <think>, two new lines, </think>, two new lines.
        text += "<think>\n\n</think>\n\n"
    return text

question = [{"role": "user", "content": "A shop sells pens at 3 for $2. How much do 12 pens cost?"}]
print(render_qwen(question, enable_thinking=False))
print("characters added:", len(render_qwen(question, enable_thinking=False)) - len(render_qwen(question)))
</script>
<script type="text/x-python" data-part="check">
_hi = [{"role": "user", "content": "Hi"}]
_on, _off = render_qwen(_hi), render_qwen(_hi, enable_thinking=False)
assert _on == "<|im_start|>user\nHi<|im_end|>\n<|im_start|>assistant\n", f"With thinking on, nothing is added: the model opens its own <think> block. You produced {_on!r}."
assert isinstance(_off, str) and _off.startswith(_on), "With thinking off, the text should be the same as before with something added at the end."
_added = _off[len(_on):]
assert "<|im_end|>" not in _added, "Do not close the assistant's turn. Only the thinking block is closed. The answer is still the model's to write."
assert _added.replace("\n", "") == "<think></think>", f"The added text should be an empty thinking block: <think> and </think> with nothing but new lines. You added {_added!r}."
assert _added == "<think>\n\n</think>\n\n", f"Nearly. The real template adds exactly <think>, two new lines, </think>, two new lines. You added {_added!r}. A model was trained on the exact characters, so count the new lines."
</script>
<div data-hint>It is one string. An empty block means the opening marker and the closing marker with nothing between them except new lines.</div>
<div data-hint><code>"&lt;think&gt;\n\n&lt;/think&gt;\n\n"</code></div>
</py-cell>

There is no switch inside the model. The template writes the thinking block itself and leaves it empty, so the model finds its thinking already done and starts the answer. Nineteen characters, four tokens. That is how we made the 105-token run in The idea.

### Exercise: drop old thinking from the history

Now write the history rule from the template above. `render_history` flattens a whole conversation. For every earlier assistant message, only the answer is kept. (The real template keeps the thinking of messages after your latest question, which matters when the model calls tools. This list has none.)

<py-cell id="d1-history" title="Exercise · a template that forgets old thinking">
<script type="text/x-python" data-part="starter">
def answer_only(content):
    return content.split("</think>")[-1].lstrip("\n")      # the template's own rule

def render_history(messages):
    text = ""
    for m in messages:
        content = m["content"]
        if m["role"] == ____:                # which role writes thinking?
            content = ____                   # keep only the answer
        text += "<|im_start|>" + m["role"] + "\n" + content + "<|im_end|>\n"
    return text + "<|im_start|>assistant\n"

chat = [
    {"role": "user", "content": "How much do 12 pens cost at 3 for $2?"},
    {"role": "assistant", "content": "<think>\n12 / 3 = 4 groups. 4 x $2 = $8.\n</think>\n\n$8."},
    {"role": "user", "content": "And 30 pens?"},
]
print(render_history(chat))
</script>
<script type="text/x-python" data-part="solution">
def answer_only(content):
    return content.split("</think>")[-1].lstrip("\n")      # the template's own rule

def render_history(messages):
    text = ""
    for m in messages:
        content = m["content"]
        if m["role"] == "assistant":                # which role writes thinking?
            content = answer_only(content)          # keep only the answer
        text += "<|im_start|>" + m["role"] + "\n" + content + "<|im_end|>\n"
    return text + "<|im_start|>assistant\n"

chat = [
    {"role": "user", "content": "How much do 12 pens cost at 3 for $2?"},
    {"role": "assistant", "content": "<think>\n12 / 3 = 4 groups. 4 x $2 = $8.\n</think>\n\n$8."},
    {"role": "user", "content": "And 30 pens?"},
]
print(render_history(chat))
</script>
<script type="text/x-python" data-part="check">
_c = [{"role": "user", "content": "Hi"}, {"role": "assistant", "content": "<think>\nShort greeting.\n</think>\n\nHello!"}, {"role": "user", "content": "Bye"}]
_got = render_history(_c)
assert "Short greeting" not in _got, f"The old thinking is still in the text: {_got!r}. For assistant messages, replace content with answer_only(content)."
assert _got == "<|im_start|>user\nHi<|im_end|>\n<|im_start|>assistant\nHello!<|im_end|>\n<|im_start|>user\nBye<|im_end|>\n<|im_start|>assistant\n", f"This should match what the real Qwen3 template produces for the same list. You produced {_got!r}."
_u = render_history([{"role": "user", "content": "What does </think> mean?"}])
assert "What does </think> mean?" in _u, "A user's message must never be cut, even if it contains the marker. Only assistant messages are trimmed."
</script>
<div data-hint>Only the model writes thinking, and the model's role is <code>"assistant"</code>.</div>
<div data-hint><code>content = answer_only(content)</code></div>
</py-cell>

The expected text in that check is what the real Qwen3 tokenizer produced for the same list. This is a design choice, and vendors differ. Anthropic's rule is the opposite for the request you send: add the whole response to `messages`, "thinking blocks included", and "Send the blocks unchanged, even the empty ones." The API then decides which earlier thinking the model sees, and its pricing page says a thinking block that stays in the context "counts as input at the length of the full thinking". Either way, the rule lives in the wrapper and not in your prompt.

### Exercise: make a base model answer

Before chat models, this was the whole craft of prompting. A base model continues a pattern, so you write the start of a pattern whose natural continuation is your answer.

<py-cell id="d2-fewshot" title="Exercise · a prompt for a base model">
<script type="text/x-python" data-part="starter">
def few_shot(examples, question):
    text = ""
    for q, a in examples:
        text += "Q: " + q + "\nA: " + a + "\n\n"
    text += ____             # the new question, laid out like the others, stopping where the answer starts
    return text

examples = [("What is the capital of Italy?", "Rome"), ("What is the capital of Japan?", "Tokyo")]
print(few_shot(examples, "What is the capital of France?"))
</script>
<script type="text/x-python" data-part="solution">
def few_shot(examples, question):
    text = ""
    for q, a in examples:
        text += "Q: " + q + "\nA: " + a + "\n\n"
    text += "Q: " + question + "\nA:"             # the new question, stopping where the answer starts
    return text

examples = [("What is the capital of Italy?", "Rome"), ("What is the capital of Japan?", "Tokyo")]
print(few_shot(examples, "What is the capital of France?"))
</script>
<script type="text/x-python" data-part="check">
_got = few_shot([("2+2?", "4")], "3+3?")
assert isinstance(_got, str) and _got.startswith("Q: 2+2?\nA: 4\n\n"), "Keep the loop as it is: each example is 'Q: …', new line, 'A: …', blank line."
assert "Q: 3+3?" in _got, f"The new question should be laid out like the examples, starting with 'Q: '. You produced {_got!r}."
assert not _got.rstrip().endswith("3+3?"), "The text ends with the question, so the likeliest continuation is a new line and then anything. End with 'A:' so that the next thing to write is the answer."
assert _got.rstrip(" ") == "Q: 2+2?\nA: 4\n\nQ: 3+3?\nA:", f"Expected the examples, then 'Q: 3+3?', a new line, and 'A:'. You produced {_got!r}."
</script>
<div data-hint>Copy the shape of one example, and leave the answer out: <code>"Q: " + question + "\nA:"</code>.</div>
</py-cell>

Paste the printed text into the Play box, press **Send to both** and read the base model's panel. `Q:` and `A:` do by hand what `<|im_start|>user` and `<|im_start|>assistant` do in a template: they show where an answer is due. The difference is that a chat model was trained on its markers, so it needs no examples, and it writes an end marker when it has finished. Watch what the base model writes after its answer. Code that uses a base model this way usually stops it at the first new line.

### What the wrapper costs

On the question about France the chat model read 37 tokens to our 7. The other 30 are the template: the default system prompt and the markers. On a real system prompt of 2,000 tokens the markers are noise. On very short requests at high volume, such as classifying one-line messages, a fixed wrapper can be most of the input bill. A closed API also wraps your messages (our reading), and you can measure the wrapper without seeing it: send a one-word message and read `usage.input_tokens`.

Thinking has a second cost in long conversations. Anthropic's pricing page says of its example: "On the next turn, those 3,000 tokens come back as input, with the prompt and the answer." Whether old thinking is kept, summarised or dropped differs by vendor and by model, so check the page for the model you use.

### Choosing how much to think

Thinking is like a build step before a deploy: it takes time and compute, and you usually read only its summary. The comparison stops there. A build passes or fails, and thinking promises nothing: a model can think for 3,000 tokens and still be wrong.

Effort is a dial with three effects: quality on hard tasks, price, and time before the first word. Vendors describe the low end plainly. Anthropic: at `low`, Claude thinks "As little as possible. It skips thinking where speed matters most." Google suggests `minimal` for "fact retrieval or classification".

A working rule:

| Task | Start with |
|---|---|
| Classify, extract, route, short chat replies | The lowest effort the model allows |
| Multi-step maths, debugging, planning, agent work | The default, then measure one level up and one down |
| Anything where a user watches a spinner | Low effort, or show progress while the model thinks |

Then test it on your own cases. Anthropic says of Claude Fable 5.2: "Most of the gain in capability is already present at `high`, and above it, gains are uneven and depend on the task." [Prompting reasoning models](#/l/8-building/prompting-reasoning) and [Choosing a model](#/l/8-building/choosing-a-model) go further.

### Open or closed: the trade

| | A closed model through an API | Open weights you run |
|---|---|---|
| To start | A key and ten lines of code | GPUs, a serving stack, someone on call |
| Cost shape | Per token, nothing when idle | Per hour of hardware, used or not |
| Your data | Goes to the vendor, under its terms | Stays on your machines |
| The template and raw output | Hidden | Yours to read and change |
| Fine-tuning | Only what the vendor offers | Anything, within the licence |
| The model changing under you | Versions are retired on the vendor's dates | The file never changes |
| Quality at the top end | The strongest models are usually closed first | Usually behind, by a margin that moves |
| Who fixes a bad template, a slow server, a crash | The vendor | You |

There is a middle path: other companies host open-weight models behind an API. You get the price shape of an API and a model you could move in-house later. Check the host's licence terms as well as the model's, because some model licences put conditions on exactly that business. [Self-hosting against an API](#/l/7-inference/self-hosting-against-an-api) does the arithmetic.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| A self-hosted chat model returns nothing, or stops after a word | No template, or no generation prompt, so no assistant turn was opened | Print the exact text sent. It should end with the open assistant marker |
| Replies ramble, repeat, or contain stray markers and role names | The wrong family's template, or a base model used as a chat model | Compare your text with the `chat_template` shipped in the model's files |
| The reply never stops | The serving code does not treat the template's end marker as a stop token | Look up the end token's id and add it to the stop list |
| Markers appear twice at the start | The template added a start token and the tokenizer added another | Tokenize the templated text with special tokens off, as the Hugging Face page advises |
| Users see `<think>` text | The app shows the raw output | Split before display, as in step 2 |
| An empty answer and a full bill | The output limit was reached during thinking | Read the stop reason and the thinking count in `usage` |
| The bill is several times the estimate | The estimate counted visible words only | Sum `output_tokens`, which includes thinking |
| Answers get slower, with no change in length | Effort was raised, or a new model version thinks more by default | Track thinking tokens per request over time |
| A model swap breaks parsing | The new model uses different markers | Keep marker names in configuration, next to the model name |
| Legal stops a launch | The weights were "open", and the licence restricts your use | Read the licence file before the prototype, not after |

### Interview questions

**What is the difference between a base model and a chat model?**
The architecture is the same. A base model has only been pretrained to continue text. A chat model has been trained further on conversations written in a fixed format with special marker tokens, so that after an opened assistant turn its likeliest continuation is a reply followed by an end marker. At inference a template writes the request in that same format.

**You type a question into a base model. What happens, and why?**
It continues the text. It gives the likeliest next tokens after a question on a page, which may be an answer, another question or a rephrasing, and it has no trained signal for stopping after one reply.

**What is a chat template, and what goes wrong without the right one?**
The recipe that turns a list of messages into the single token sequence the model was trained on: role markers, end markers, sometimes a default system prompt, and a generation prompt that opens the assistant's turn. With the wrong one the model is reading a format it never saw, and quality drops quietly: empty replies, rambling, stray markers. With none, a chat model may simply end the message.

**What are reasoning tokens, and why do they matter for cost and latency?**
Tokens the model writes as working before its answer. They are generated like any others, so they are billed as output and they delay the first visible word. They also count against the output limit, so a low limit can use up the whole budget on thinking and return no answer.

**A reasoning model returns an empty string in production. Where do you look?**
At the stop reason and the usage for that request. If it stopped at the token limit and the thinking count is close to the limit, the answer was never written. Raise the limit or lower the effort. Only then look at the prompt.

**Is an open-weights model open source?**
Usually not. Open weights means the parameter file can be downloaded under some licence. The Open Source Initiative's definition for AI also asks for the code and enough information about the training data to build an equivalent system, and for terms that allow any use. Many open-weight licences restrict commercial use or the selling of model access.

**When would you choose open weights over a closed API?**
When data must stay on your own machines, when you need to fine-tune or control the template and raw output, when volume is steady and high enough that owned hardware is cheaper, or when you cannot accept a vendor retiring the model. Against that: you take on serving, on-call and upgrades, and the strongest models are usually closed first.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="training plus a wrapper">

The same prompt goes to a base model and to a chat model built from it. What two things differ, and what does each model do with the prompt?

<div slot="answer">

The training and the text. The chat model had more training, on conversations written with marker tokens, and its request is wrapped by a chat template that ends with an opened assistant turn. The base model receives the prompt as it is and continues it, with no reason to stop. The chat model continues the wrapped text, which means writing a reply and then the end marker.

</div>
</recall-q>
<recall-q id="r2" answer="$0.078">

A model costs $4 per million input tokens and $20 per million output tokens. A request has 2,000 input tokens, 3,000 thinking tokens and a 500-token answer. What is the bill, and what would it be without the thinking?

<div slot="answer">

Thinking is billed as output. With: 2,000 × $4 + 3,500 × $20 per million = $0.008 + $0.070 = **$0.078**. Without: $0.008 + $0.010 = **$0.018**. The thinking is 4.3 times the bill, and it is also all written before the first word of the answer.

</div>
</recall-q>
<recall-q id="r3">

What can you do with an open-weights model that you cannot do with a closed one, and why is "open weights" not the same as "open source"?

<div slot="answer">

You hold the file, so you can run it on your own machines, read its template and its raw output, and fine-tune it, within its licence. Open source asks for more: the training code and enough information about the data to rebuild an equivalent model, under terms that allow any use. Many open-weight licences also restrict commercial use or selling access to the model.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="hf-chat-templates,smollm2-135m-instruct-card,qwen3-06b-card,anthropic-thinking-overview,anthropic-thinking-pricing,openai-reasoning-guide,gemini-thinking-docs,osi-open-source-ai-definition"></res-list>
