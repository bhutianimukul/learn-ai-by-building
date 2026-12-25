---
id: 8-building/structured-output
title: Structured output
build: JSON from a model three ways (ask, validate and retry, a grammar that removes invalid tokens), with a mask you write yourself and the failures of each way counted on 100 recorded runs.
minutes: 20
moving: true
checked: 2026-12-25
review_after: 2027-01-24
needs: ["json-schema", "generate-loop", "probability-distribution-basics", "stop-reason"]
widget: structured-output
sources:
  - Anthropic, Structured outputs | https://platform.claude.com/docs/en/build-with-claude/structured-outputs | opened 2026-12-25
  - Anthropic, Troubleshooting structured outputs | https://platform.claude.com/docs/en/build-with-claude/structured-outputs/troubleshooting | opened 2026-12-25
  - Anthropic, Structured outputs schema rules | https://platform.claude.com/docs/en/build-with-claude/structured-outputs/schema-rules | opened 2026-12-25
  - Anthropic, Strict tool use | https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use | opened 2026-12-25
  - Anthropic, Structured outputs on Claude 5.5 and earlier | https://platform.claude.com/docs/en/build-with-claude/structured-outputs/earlier-models | opened 2026-12-25
  - Anthropic, Stop reasons and fallback | https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons | opened 2026-12-25
  - Will Kurt (.txt), Say What You Mean: A Response to 'Let Me Speak Freely' | https://blog.dottxt.ai/say-what-you-mean.html | opened 2026-12-25
  - OpenAI, Structured model outputs | https://developers.openai.com/api/docs/guides/structured-outputs | opened 2026-12-25
  - OpenAI, Introducing Structured Outputs in the API | https://openai.com/index/introducing-structured-outputs-in-the-api/ | 2024-08-06
  - llama.cpp, GBNF Guide | https://github.com/ggml-org/llama.cpp/blob/master/grammars/README.md | opened 2026-12-25
  - Willard and Louf, Efficient Guided Generation for Large Language Models | https://arxiv.org/abs/2307.09702 | 2023-07-19
  - Tam et al., Let Me Speak Freely? A Study on the Impact of Format Restrictions on Performance of Large Language Models | https://arxiv.org/abs/2408.02442 | 2024-08-05
  - Hugging Face TB, SmolLM2-135M-Instruct, file listing at the pinned commit | https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct/tree/12fd25f77366fa6b3b4b768ec3050bf629380bac/onnx | opened 2026-12-25
  - LinkedIn, Musings on building a Generative AI product | https://www.linkedin.com/blog/engineering/generative-ai/musings-on-building-a-generative-ai-product | 2024-04-25
  - Microsoft, Separating Deterministic Extraction from AI Inference in Industrial Summarization | https://devblogs.microsoft.com/microsoft-frontier-company-engineering/separating-deterministic-extraction-from-ai-inference/ | 2026-06-19
---

A program cannot read a paragraph. When a model's reply feeds code, the reply has to be data: [[JSON|structured-output]] with the keys and types the code expects, every time. There are three ways to get it. You can ask in the prompt. You can check each reply and ask again when it is wrong. Or you can change the loop that writes the reply, so that a wrong shape cannot be written, as long as the reply finishes. In this lesson you build the third way yourself, in about ten lines, and you count what each of the three did on 100 recorded runs. Then you count something none of them fixes.

### What runs on this page

- **The 100 runs are a recording of a real model**: SmolLM2-135M-Instruct, a small open model with 135 million [[weights]], run by the makers of this site in a desktop browser on 25 December 2026. It always took the most likely next [[token]], which is called [[greedy decoding|greedy-decoding]], and wrote at most 48 tokens. It is far weaker than Claude or GPT, so read every count as that model's count.
- **The grammar in the recording is ours.** A [[grammar|output-grammar]] is a rule that says which text is allowed. Ours is the few lines you write here, not a vendor's feature.
- **The mechanism runs on a toy model**: a lookup table with numbers we chose. It is not evidence of what any model does.
- **No cell calls a model, and nothing here costs money.** We had no API key, so this page claims no result for Claude or GPT.

## Predict

A support message goes in. This JSON should come out:

```
{"category": "shipping", "order_id": "W8357", "urgent": true}
```

The small model did this for 100 messages. At every step, a grammar removed each token that would have broken the format. So all 100 replies are **valid**: they fit the **schema**, the written description of the shape. Here that is three keys, an allowed category, an order number or `null`, and `true` or `false`.

<predict-q id="p-right" kind="choice">

How many of those 100 valid replies have all three values right?

- 91
- 60
- 25
- <span data-correct>9</span>

<div slot="reveal">

**9 of 100.** Every reply has the right shape, and 91 of them say something false about the message. All 100 say `"category": "shipping"`.

**Valid JSON is not correct JSON.** A schema guarantees the shape of a finished reply. It never guarantees that the values are true.

Without the grammar, the same model and prompt gave 97 valid replies and 7 right ones. So the grammar repaired 3 shapes and almost no answers.

A model more than ten times larger, recorded on another machine (its table is in Go deeper), wrote 1 invalid reply in 200 when it was simply asked, and got at most 32 of 100 right. We did not measure a hosted model. Anthropic and OpenAI both say in their documentation that valid output can hold wrong values.

</div>
</predict-q>

## Play

The box below runs the toy model. It knows 12 tokens and should write `{"urgent": true}` or `{"urgent": false}`. It is a chatty toy: it likes to begin with `Sure`. The box has a second toy, **unwilling**, which Go deeper uses.

1. Press **Generate** with the grammar **off**. Read the text. It has two faults that would stop a JSON parser such as Python's `json.loads`. Find both.
2. Guess what the same toy writes with the grammar **on**. Then switch it on.
3. Keep the grammar on and set **max tokens**, the limit on how many tokens the toy may write, to 4. Is the result JSON?

<json-lab id="lab"></json-lab>

The player shows the run you just set up, one token at a time. It stops once or twice to ask you something.

<flow-player flow="constrained-steps" input-from="#lab" title="One token at a time, with and without the grammar"></flow-player>

## The idea

The job is the one from Predict. The contract is written as a [[JSON Schema|json-schema]]:

<catch-up id="json-schema">

In this lesson: the schema has three required keys. `category` is one of four strings. `order_id` is a capital letter and four digits, or `null`. `urgent` is `true` or `false`. No other key is allowed.

</catch-up>

There are three places to enforce it.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 310 250" role="img" aria-label="Three places to enforce a format: in the prompt before the reply, in a check after the reply, and inside the loop at every token.">
  <text x="10" y="26" font-size="18">1. ask</text>
  <text x="96" y="26" font-size="15" class="soft">in the prompt. hope.</text>
  <text x="10" y="86" font-size="18">2. validate, retry</text>
  <text x="24" y="110" font-size="15" class="soft">after the reply. costs a call.</text>
  <path class="ink" d="M196 78 Q236 60 236 92 Q236 118 204 110 M212 102 L202 110 L212 118"/>
  <text x="10" y="170" font-size="18">3. constrain</text>
  <text x="24" y="194" font-size="15" class="soft">inside the loop, at every token</text>
  <path class="ink hl" d="M8 178 Q70 184 128 177"/>
  <text x="10" y="236" font-size="15" class="soft">only 3 blocks a wrong token</text>
</svg>
</figure>

1. **Ask.** Say in the prompt what you want.
2. **Validate and retry.** A [[validator]] checks each reply. When it fails, send the reply back with the error and ask again.
3. **Constrain.** A model writes one token at a time: it gives every token a probability, and a loop picks one. [[Constrained decoding|constrained-decoding]] adds one step to that loop. Before the pick, **every token that would break the format gets probability zero**. The rest are scaled up so they add up to 1 again.

Here is step 3 with the toy's numbers, after it has written `{"urgent":`.

| Next token | The toy's probability | Allowed? | After the mask |
|---|---|---|---|
| ` yes` | 0.5 | no: not a JSON value | 0 |
| ` true` | 0.3 | yes | 0.3 ÷ 0.5 = **0.6** |
| ` false` | 0.2 | yes | 0.2 ÷ 0.5 = **0.4** |

The toy's favourite was ` yes`. It can no longer be picked, so the toy writes ` true`. The divisor, 0.5, is the share the model itself gave to the allowed tokens. When that share is small, the grammar is overruling the model.

Now the recording. Two prompts carry the same instructions and the same two examples. **plain** puts everything in one message. **turns** gives the examples as earlier turns of the conversation: a user message with a support text, then an assistant message with its JSON. Each was run in all three ways on the same 100 messages.

| Prompt | Way | Invalid | Valid, a value wrong | All right | Model calls |
|---|---|---|---|---|---|
| plain | ask | 100 | 0 | 0 | 100 |
| plain | validate and retry | 100 | 0 | 0 | 300 |
| plain | constrain | **0** | 97 | 3 | 100 |
| turns | ask | 3 | 90 | 7 | 100 |
| turns | validate and retry | 3 | 90 | 7 | 106 |
| turns | constrain | **0** | 91 | 9 | 100 |

Browse the replies. Pick a prompt and a way, then click a square to see the message, the reply and what the validator said.

<json-lab id="runs" view="runs"></json-lab>

Four things to read from the table.

- **Asking depends on the wording.** Another layout of the same request took the invalid replies from 100 to 3. Both layouts were tried on ten other messages first.
- **Retrying fixed nothing for this model.** 206 extra calls, and not one invalid reply became valid. That is a fact about a very weak model, not about retries. Go deeper shows why.
- **The grammar gave 0 invalid replies with either prompt.** That is true by construction for a reply that reaches its end, as all of these did.
- **Valid is not correct.** Look at the column "Valid, a value wrong". The grammar moved replies into it, not past it.

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="A common mistake, crossed out: fits the schema means a right answer. The right version: fits the schema means the right shape, and the values still need a test.">
  <text x="12" y="34" font-size="21">fits the schema = a right answer</text>
  <path class="ink no" d="M6 29 L330 22"/>
  <text x="344" y="34" font-size="17" class="soft">no</text>
  <path class="ink" d="M40 48 L40 72 M33 64 L40 74 L47 64"/>
  <text x="12" y="104" font-size="21">fits the schema = the right shape.</text>
  <text x="12" y="132" font-size="21">the values still need a test</text>
  <path class="ink hl" d="M10 141 Q130 148 262 140"/>
</svg>
</figure>

## Code along

Four steps. Each cell has gaps marked `____`. Replace them and press **Run**. If a gap is left, the run stops and says so. If Python stops with an error of its own, press **Hint**: the hints explain the likely ones.

The toy is loaded in every cell. `VOCAB` is its 12 tokens. One of them, `<end>`, is the [[end token|end-token]]: the model picks it to say that it has finished. `toy_probs(tokens)` returns the toy's probability for each token, given the tokens so far. `TOY_VALID` lists the two whole texts the schema allows, `{"urgent": true}` and `{"urgent": false}`. `fits(text)` is `True` when `text` is the start of one of them, or all of it.

### Step 1: which tokens may come next

<py-cell id="s1-allowed" title="Step 1 · allowed" uses="json_runs">
<script type="text/x-python" data-part="starter">
def allowed(text):
    """The tokens that can follow `text` without leaving the schema."""
    ok = [tok for tok in VOCAB if tok != "<end>" and ____]     # the text plus this token must still fit
    if text in TOY_VALID:               # the object is whole: now, and only now, the model may stop
        ok.append("<end>")
    return ok

for text in ["", '{"urgent":', '{"urgent": true', '{"urgent": true}']:
    print(f"{text!r:20} -> {allowed(text)}")
</script>
<script type="text/x-python" data-part="solution">
def allowed(text):
    """The tokens that can follow `text` without leaving the schema."""
    ok = [tok for tok in VOCAB if tok != "<end>" and fits(text + tok)]     # the text plus this token must still fit
    if text in TOY_VALID:               # the object is whole: now, and only now, the model may stop
        ok.append("<end>")
    return ok

for text in ["", '{"urgent":', '{"urgent": true', '{"urgent": true}']:
    print(f"{text!r:20} -> {allowed(text)}")
</script>
<script type="text/x-python" data-part="check">
_a = allowed('{"urgent":')
assert isinstance(_a, list), "allowed should return a list of tokens."
assert _a != ['{"'], "After {\"urgent\": you allowed only {\". You tested the token alone: fits(tok). Test the text with the token added to it: fits(text + tok)."
assert len(_a) < 6, f"After {{\"urgent\": you allowed {len(_a)} tokens, nearly all of them. The test in the gap gives the same answer for every token: fits(text) alone does that, and so does True. Test the text with the token added: fits(text + tok)."
assert _a == [" true", " false"], f"After {{\"urgent\": only ' true' and ' false' may follow. You returned {_a}."
assert allowed("") == ['{"'], f"At the start only {{\" may come: every valid text begins with it. You returned {allowed('')}."
assert allowed('{"urgent": true') == ["}"], f"After the value only }} may follow. You returned {allowed(chr(123) + chr(34) + 'urgent' + chr(34) + ': true')}."
assert allowed('{"urgent": true}') == ["<end>"], "When the object is whole, the only allowed token is <end>. Keep the two lines that append it."
assert allowed('{"urgent": yes') == [], "A text that has already left the schema has no allowed next token."
</script>
<div data-hint>The question for each token is: if I add it, is the text still the start of something valid? That is <code>fits(text + tok)</code>.</div>
<div data-hint>If Python says <code>TypeError: fits() takes 1 positional argument but 2 were given</code>: <code>fits</code> takes one text. Join the two with <code>+</code>, not a comma.</div>
</py-cell>

At the start one token of the twelve is allowed. `Sure` is not one of them, however much the model likes it.

### Step 2: the mask

<catch-up id="probability-distribution-basics">

In this lesson: after `{"urgent":` the toy gives ` yes` 0.5, ` true` 0.3 and ` false` 0.2. They add up to 1. Removing ` yes` leaves 0.5, so the two that remain are divided by 0.5 to add up to 1 again.

</catch-up>

<py-cell id="s2-mask" title="Step 2 · mask" uses="json_runs">
<script type="text/x-python" data-part="starter">
def mask(probs, ok):
    kept = [____ for p, tok in zip(probs, VOCAB)]      # p for an allowed token, 0.0 for every other one
    total = sum(kept)                                  # the share the model itself gave the allowed tokens
    return [____ for p in kept]                        # scale up, so that they add up to 1 again

probs = toy_probs(['{"', "urgent", '":'])              # the toy after {"urgent":
after = mask(probs, [" true", " false"])
for tok, p, q in zip(VOCAB, probs, after):
    if p or q:
        print(f"{tok!r:9} {p:.2f} -> {q:.2f}")
</script>
<script type="text/x-python" data-part="solution">
def mask(probs, ok):
    kept = [p if tok in ok else 0.0 for p, tok in zip(probs, VOCAB)]   # p if allowed, else 0.0
    total = sum(kept)                                  # the share the model itself gave the allowed tokens
    return [p / total for p in kept]                   # scale up, so that they add up to 1 again

probs = toy_probs(['{"', "urgent", '":'])              # the toy after {"urgent":
after = mask(probs, [" true", " false"])
for tok, p, q in zip(VOCAB, probs, after):
    if p or q:
        print(f"{tok!r:9} {p:.2f} -> {q:.2f}")
</script>
<script type="text/x-python" data-part="check">
_p = toy_probs(['{"', "urgent", '":'])
_m = mask(_p, [" true", " false"])
_d = dict(zip(VOCAB, _m))
assert len(_m) == len(VOCAB), "mask should return one number for every token in VOCAB."
assert not (_d[" yes"] != 0 and len(set(_m)) == 1), f"Every token came out as {_m[0]:.2f}, the removed ones too. The second gap must use each kept number in turn: p / total"
assert _d[" yes"] == 0, f"' yes' is not allowed, so it must get 0. Yours has {_d[' yes']}. In `kept`, use p when the token is in ok, and 0.0 otherwise."
assert abs(sum(_m) - 0.5) > 1e-9, "Your result adds up to 0.5, not 1. The tokens were cut and not scaled up. Divide each kept value by `total`, which is sum(kept), not by sum(probs)."
assert abs(_d[" true"] - 0.5) > 1e-9, "' true' and ' false' came out equal, 0.5 each. Keep the model's own numbers for the allowed tokens (p), so that their ratio stays 0.3 to 0.2."
assert abs(_d[" true"] - 0.6) < 1e-9 and abs(_d[" false"] - 0.4) < 1e-9, f"Expected ' true' 0.6 and ' false' 0.4. Yours: {_d[' true']:.3f} and {_d[' false']:.3f}."
assert abs(sum(_m) - 1) < 1e-9, f"The result must add up to 1. Yours adds up to {sum(_m):.3f}."
_s = dict(zip(VOCAB, mask(toy_probs([]), ['{"'])))
assert abs(_s['{"'] - 1) < 1e-9 and _s["Sure"] == 0, "At the start only {\" is allowed, so it should get 1.0 and Sure should get 0."
</script>
<div data-hint>The first gap: <code>p if tok in ok else 0.0</code>.</div>
<div data-hint>The second gap: <code>p / total</code>.</div>
<div data-hint>If Python says <code>ZeroDivisionError</code>: <code>kept</code> is all zeros, so no token was kept. Test the token, not its number: <code>tok in ok</code>, not <code>p in ok</code>. If it says <code>TypeError: unsupported operand</code>, a removed token got <code>None</code>: it must get <code>0.0</code>.</div>
</py-cell>

### Step 3: the loop

<catch-up id="generate-loop">

In this lesson: the loop asks the toy for probabilities, picks the most likely token, adds it to the text and goes round again, until the end token or the limit. The mask is one extra line between "ask" and "pick".

</catch-up>

<py-cell id="s3-loop" title="Step 3 · generate" uses="json_runs" needs="s1-allowed,s2-mask">
<script type="text/x-python" data-part="starter">
def generate(model="chatty", grammar=True, max_tokens=12):
    tokens, text = [], ""
    while ____:                                        # stop at the limit
        probs = toy_probs(tokens, model)               # 1. the model: a probability for every token
        if ____:
            probs = mask(probs, allowed(text))         # 2. the grammar: zero for what would break the schema
        best = VOCAB[probs.index(max(probs))]          # 3. greedy: the most likely token that is left
        if best == "<end>":
            return {"text": text, "stop": "end"}
        tokens.append(best)
        text += best
    return {"text": text, "stop": "max_tokens"}

print("grammar off:", generate(grammar=False))
print("grammar on: ", generate(grammar=True))
print("limit of 4: ", generate(grammar=True, max_tokens=4))
</script>
<script type="text/x-python" data-part="solution">
def generate(model="chatty", grammar=True, max_tokens=12):
    tokens, text = [], ""
    while len(tokens) < max_tokens:                    # stop at the limit
        probs = toy_probs(tokens, model)               # 1. the model: a probability for every token
        if grammar:
            probs = mask(probs, allowed(text))         # 2. the grammar: zero for what would break the schema
        best = VOCAB[probs.index(max(probs))]          # 3. greedy: the most likely token that is left
        if best == "<end>":
            return {"text": text, "stop": "end"}
        tokens.append(best)
        text += best
    return {"text": text, "stop": "max_tokens"}

print("grammar off:", generate(grammar=False))
print("grammar on: ", generate(grammar=True))
print("limit of 4: ", generate(grammar=True, max_tokens=4))
</script>
<script type="text/x-python" data-part="check">
_off, _on = generate(grammar=False), generate(grammar=True)
assert isinstance(_on, dict) and set(_on) == {"text", "stop"}, "generate should return the dictionary with text and stop."
assert _off["text"] != '{"urgent": true}', "With grammar=False the mask must not run. Yours masked anyway. The second gap is just: grammar"
assert _on["text"] != 'Sure!{"urgent": yes}', "With grammar=True the mask must run. Yours never masked. The second gap is just: grammar"
assert _off["stop"] != "max_tokens", f"With the default limit of 12 tokens the toy should finish on its own. Yours was stopped by the limit after {_off['text']!r}. Are you counting characters? len(text) counts characters. The limit is in tokens: len(tokens) < max_tokens"
assert _off == {"text": 'Sure!{"urgent": yes}', "stop": "end"}, f"Without the grammar the toy writes Sure!{{\"urgent\": yes}}. Yours: {_off}"
assert _on == {"text": '{"urgent": true}', "stop": "end"}, f"With the grammar the toy writes {{\"urgent\": true}}. Yours: {_on}"
_cut = generate(grammar=True, max_tokens=4)
assert _cut["stop"] != "end", "generate(max_tokens=4) ran to the end. The loop ignores the limit. The first gap: len(tokens) < max_tokens"
assert _cut["text"] != '{"urgent": true}', "With a limit of 4 your loop wrote 5 tokens. At most 4 means <, not <=."
assert _cut == {"text": '{"urgent": true', "stop": "max_tokens"}, f"With a limit of 4 the text is cut after 4 tokens: {{\"urgent\": true and no closing brace. Yours: {_cut}"
assert generate("unwilling", True)["text"] == '{"urgent": false}', "The model name must be passed on: toy_probs(tokens, model)."
</script>
<div data-hint>The loop may run while fewer than <code>max_tokens</code> tokens have been written: <code>len(tokens) &lt; max_tokens</code>.</div>
<div data-hint>The mask runs only when the caller asked for it: <code>if grammar:</code>.</div>
<div data-hint>If Python says <code>TypeError: '&lt;' not supported between instances of 'list' and 'int'</code>: you compared the list itself with a number. Compare its length: <code>len(tokens)</code>.</div>
</py-cell>

Read the third line of output. Every token passed the grammar, and `{"urgent": true` is still not JSON.

### Step 4: count the recording

Now the real model. `replies(prompt, way)` returns the 100 final replies for one row of the table, and `calls(prompt, way)` the number of model calls behind them. `problem(reply)` is the validator: it returns `None` when the reply fits the schema, and otherwise a line that says what is wrong. Each message in `INPUTS` has a `gold` dictionary: what the message really says.

<py-cell id="s4-count" title="Step 4 · invalid, wrong or correct" uses="json_runs">
<script type="text/x-python" data-part="starter">
def verdict(reply, gold):
    if ____:                         # the validator found a fault
        return "invalid"
    return ____                      # the word "correct" when the parsed reply equals gold, otherwise the word "wrong"

def count(replies_):
    tally = {"invalid": 0, "wrong": 0, "correct": 0}
    for reply, item in zip(replies_, INPUTS):
        tally[verdict(reply, item["gold"])] += 1
    return tally

try:
    for prompt in ["plain", "turns"]:
        for way in ["ask", "retry", "constrained"]:
            print(f"{prompt:6} {way:12} {count(replies(prompt, way))}   calls: {calls(prompt, way)}")
except ValueError:
    print("verdict tried to parse a reply that is not JSON. Ask problem(reply) first.")
except KeyError as err:
    print(f"verdict returned {err}. It must return one of the words 'invalid', 'wrong' or 'correct'.")
</script>
<script type="text/x-python" data-part="solution">
def verdict(reply, gold):
    if problem(reply) is not None:   # the validator found a fault
        return "invalid"
    return "correct" if json.loads(reply) == gold else "wrong"   # parsed, then compared as data

def count(replies_):
    tally = {"invalid": 0, "wrong": 0, "correct": 0}
    for reply, item in zip(replies_, INPUTS):
        tally[verdict(reply, item["gold"])] += 1
    return tally

try:
    for prompt in ["plain", "turns"]:
        for way in ["ask", "retry", "constrained"]:
            print(f"{prompt:6} {way:12} {count(replies(prompt, way))}   calls: {calls(prompt, way)}")
except ValueError:
    print("verdict tried to parse a reply that is not JSON. Ask problem(reply) first.")
except KeyError as err:
    print(f"verdict returned {err}. It must return one of the words 'invalid', 'wrong' or 'correct'.")
</script>
<script type="text/x-python" data-part="check">
_g = {"category": "bug", "order_id": None, "urgent": False}
_good = '{"category": "bug", "order_id": null, "urgent": false}'
try:
    _v = verdict('{"category": "bug"', _g)
except ValueError:
    raise AssertionError("verdict crashed on a reply that is not JSON. Ask the validator first, and only parse when it found no fault: `if problem(reply) is not None: return \"invalid\"`.")
assert _v == "invalid", f"A reply that is cut off is invalid. You returned {_v!r}. The first gap: problem(reply) is not None"
assert isinstance(verdict(_good, _g), str), f"verdict returned {verdict(_good, _g)!r}, which is not a word. The second gap must give a word: \"correct\" if json.loads(reply) == gold else \"wrong\""
assert verdict(_good, _g) != "invalid", "A reply that fits the schema came out invalid. problem() returns None when there is NO fault, so the test is: problem(reply) is not None"
assert verdict('{"category": "suspension", "order_id": null, "urgent": false}', _g) == "invalid", "This reply parses as JSON, but 'suspension' is not an allowed category. json.loads alone cannot see that. Use problem(reply)."
assert verdict('{"category": "shipping", "order_id": null, "urgent": false}', _g) != "correct", "A valid reply with the wrong category came out correct. Valid is not correct: compare the parsed reply with gold."
assert verdict(_good, _g) != "wrong", "A reply with all three values right came out wrong. Compare the parsed reply with gold: json.loads(reply) == gold. The reply itself is a string, and gold is a dictionary."
assert verdict(_good, _g) == "correct" and verdict('{"category": "shipping", "order_id": null, "urgent": false}', _g) == "wrong", "verdict should return 'correct' when json.loads(reply) == gold, and 'wrong' otherwise."
assert verdict('{"urgent":false,"category":"bug","order_id":null}', _g) == "correct", "The same three values in another key order and without spaces came out wrong. You compared text with text. Parse the reply and compare the data: json.loads(reply) == gold"
assert count(replies("turns", "constrained")) == {"invalid": 0, "wrong": 91, "correct": 9}, f"turns, constrained should count 0 invalid, 91 wrong, 9 correct. Yours: {count(replies('turns', 'constrained'))}"
assert count(replies("turns", "ask")) == {"invalid": 3, "wrong": 90, "correct": 7}, f"turns, ask should count 3, 90, 7. Yours: {count(replies('turns', 'ask'))}"
assert count(replies("plain", "ask"))["invalid"] == 100, "plain, ask: all 100 replies are invalid."
</script>
<div data-hint><code>problem(reply)</code> returns <code>None</code> for a reply that fits. So a fault is <code>problem(reply) is not None</code>.</div>
<div data-hint>The second gap: <code>"correct" if json.loads(reply) == gold else "wrong"</code>.</div>
<div data-hint>If the output says that verdict returned <code>True</code> or <code>False</code>: the comparison alone is not enough. <code>count</code> looks the result up as a word, so return <code>"correct"</code> or <code>"wrong"</code>.</div>
</py-cell>

You have printed the table from The idea. Keep the middle number in view. In every row of the small model that has valid replies at all, at least 90 of them are wrong. Valid JSON is not correct JSON, and only the comparison with `gold` can tell the two apart.

## Break it

<break-it id="b1">

**Experiment 1: a lower token limit.** Take the 100 constrained replies of the `turns` prompt. Each token in them was allowed by the grammar. Now suppose the limit had been 20 tokens, not 48. Greedy decoding with a lower limit writes the same tokens and stops sooner, so the recording can answer this without another run.

<predict-q id="b1-p" kind="choice">

With a limit of 20 tokens, how many of the 100 replies are still valid JSON?

- 100: the grammar checked every token
- <span data-correct>82: some replies are longer than others</span>
- 0: a limit always cuts the object

</predict-q>

<py-cell id="b1-cell" uses="json_runs">
<script type="text/x-python" data-part="starter">
def cut(run, limit):
    """The text the same run gives with a limit of `limit` tokens."""
    return "".join(tok for tok in run["tokens"][:limit] if tok != "<end>")

limit = 20
texts = [cut(run, limit) for run in RUNS["turns"]["constrained"]]
print("limit", limit, count(texts))
for item, text in zip(INPUTS, texts):
    if problem(text):
        print("  ", text)
</script>
</py-cell>

<div slot="why">

**82.** The 18 broken replies all stop at the same place: just after the order number, before the `urgent` key. They are the replies in which the model wrote an order number. An order number costs five more tokens than `null`, so those replies run past the limit.

The grammar's promise is about the next token: it keeps the text a valid start. Only the last token makes it a valid whole, and a limit can stop the loop before that.

The failure is not random either. It hits the longer replies. In production those are the long documents and the records with many fields, often the inputs that matter most.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a schema with no way to say "none".** 40 of the 100 messages have no order number. The schema allowed `null` for them. Remove that: `order_id` must now be a capital letter and four digits. A teammate might do this to "make the field reliable".

<predict-q id="b2-p" kind="number" answer="40">

The 40 messages without an order number were run again under the stricter grammar. How many of the 40 replies contain an order number?

</predict-q>

<py-cell id="b2-cell" uses="json_runs">
<script type="text/x-python" data-part="starter">
print(NO_NULL_ITEMS[0]["text"])
print(NO_NULL_RUNS[0]["reply"])
print()
ids = [json.loads(run["reply"])["order_id"] for run in NO_NULL_RUNS]
print("order numbers written:", {i: ids.count(i) for i in set(ids)})
# feed(grammar, text) == EPS means: the grammar accepts the whole text. Go deeper builds it.
print("all 40 fit the stricter schema:", all(feed(GRAMMAR_NO_NULL, run["reply"]) == EPS for run in NO_NULL_RUNS))

no_number = [item["gold"]["order_id"] is None for item in INPUTS]
with_null = [json.loads(reply)["order_id"] for reply, none in zip(replies("turns", "constrained"), no_number) if none]
print("the same 40 when null was allowed:", {str(i): with_null.count(i) for i in set(with_null)})
</script>
</py-cell>

<div slot="why">

**All 40.** It could not be otherwise: the grammar left no other token. Every one of them is `K2210`, the order number in the prompt's first example. It looks real, it matches the pattern, and it passes every check you could write on the reply alone.

This is the failure a schema cannot catch, and here the schema caused it. A required field with no "none" value forces the model to invent one. Anthropic's troubleshooting page says the same of Claude: "Keep the property required, and allow `null` if your input might lack a value for it. Otherwise, Claude might make up a value."

Allowing `null` makes an honest answer possible. It does not make it certain: with `null` allowed, this model still wrote `K2210` for 5 of the 40.

</div>
</break-it>

## In real models

The recording is one very small model. What we expect to carry over to any model, from the vendors' own pages and from what you just counted:

- **Shape and truth are separate guarantees.** A grammar can give you the first. Only an [[eval]] measures the second: a set of inputs whose right answers you know (labelled inputs), scored by code.
- **The guarantee has exits.** A reply that was cut off or refused may not fit the schema, and vendors document a few other cases. Read the [[stop reason|stop-reason]], the field that says why the reply ended, before you parse.
- **A schema steers the reply.** A mask changes what can be picked, and some APIs also show the model the schema (Anthropic does; llama.cpp, an open-source program that runs models, does not). A required field with no "none" value can get a made-up one.
- **Asking still matters.** In this recording, with the grammar on, the model got 3 of 100 right with one prompt and 9 with the other. The grammar fixes the shape of whatever the model was going to say.
- **Keep a validator anyway.** It catches the exits, the business rules a schema cannot express, and the day someone turns the feature off.

<catch-up id="stop-reason">

In this lesson: a reply with a schema is safe to parse only when the model finished on its own. `max_tokens` means it was cut off, and `refusal` means it declined. In both cases the text may not fit the schema.

</catch-up>

Experiment 1 has a second trap. The 82 replies that survived a limit of 20 tokens are whole only by luck. The limit stopped every run before the model wrote its end token, so a real API would report the stop reason `max_tokens` for all 100. Anthropic's rule is to parse "only when `stop_reason` is `end_turn`". By that rule none of the 100 is safe to use.

<right-now checked="2026-12-25">

**The switch, at the two vendors.** Read on 25 December 2026. Quotations are the vendors' words. <claim-tag kind="documented"></claim-tag>

| | Anthropic (Messages API) | OpenAI (Responses API) |
|---|---|---|
| Where the schema goes | `output_config.format`, with `type: "json_schema"` and `schema` | `text.format`, with `type: "json_schema"`, a `name`, `schema` and `strict: true` |
| What is promised | Responses "follow a specific schema". Also: "In rare cases, a response might not match your schema." | It "constrains completed, non-refusal model output" to your schema |
| A refusal | Status 200 and `stop_reason: "refusal"`. "The output might not match your schema, because the refusal message takes precedence over schema constraints." | A separate `refusal` field, because "a refusal does not necessarily follow the schema" |
| A cut-off | `stop_reason: "max_tokens"`. The output "might be short, empty, or incomplete, and not match your schema." | The response is marked `incomplete`, with the reason `max_output_tokens` |
| The model could not match | `stop_reason: "schema_enforcement_failed"`, on models later than Claude 5.5. "Discard the response". Claude 5.5 and earlier don't return it | We found no equivalent on the page |
| Capital letters in `enum` | On Claude 5.5 and earlier, including Haiku 5.5, a value can differ from your schema in capitalization, with a normal stop reason. Compare case-insensitively | We found nothing about this on the page |
| Wrong values | "Otherwise, Claude might make up a value." | "Structured Outputs can still contain mistakes." |
| A new schema | Compiled "before Claude runs, which can add latency for a large schema". Cached "for up to 24 hours since last use" | "the first request you make with any schema will have additional latency" |
| Schema rules | `additionalProperties` "must be set to `false` for objects". No numeric limits such as `minimum`. `minLength` and `maxLength` are accepted and not enforced | Every field must be `required`. `null` stands in for optional. Up to 5,000 properties and 10 levels of nesting |

If you cannot tell which group your model is in, handle both: treat `schema_enforcement_failed` as no data, and compare `enum` values without regard to case.

**The mechanism.** OpenAI described it when it launched the feature in August 2024: "we convert the supplied JSON Schema into a context-free grammar", and after every token the engine works out which tokens are valid next and uses that list "to mask the next sampling step, which effectively lowers the probability of invalid tokens to 0." That is the loop you wrote in step 3. <claim-tag kind="documented"></claim-tag> Anthropic says its API "compiles JSON schemas into grammars" and does not describe the sampling step. That it works the same way is our reading. <claim-tag kind="inferred"></claim-tag>

**How often does asking fail on a hosted model?** OpenAI's 2024 launch post reports three scores on its own test of complex schemas: an older model, `gpt-4-0613`, "scores less than 40%"; the then-new model without the constraint reached 93%; and the same model with the feature on "scores a perfect 100%". Those are 2024 models on OpenAI's test. We found no current figure on either vendor's pages. <claim-tag kind="not-public"></claim-tag>

Sources: [Anthropic: structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs) · [Anthropic: troubleshooting](https://platform.claude.com/docs/en/build-with-claude/structured-outputs/troubleshooting) · [Anthropic: schema rules](https://platform.claude.com/docs/en/build-with-claude/structured-outputs/schema-rules) · [OpenAI: structured model outputs](https://developers.openai.com/api/docs/guides/structured-outputs) · [OpenAI: introducing Structured Outputs](https://openai.com/index/introducing-structured-outputs-in-the-api/)

</right-now>

### The request, in both dialects

These two bodies ask for this lesson's schema. They use the field names in the table above. We wrote them and did not send them: we had no key. `SCHEMA` stands for the contract written as a JSON Schema object. The library behind this page's cells has it under that name: `print(SCHEMA)` in any cell shows it.

```
Anthropic, POST /v1/messages
{"model": "<a model id>", "max_tokens": 1024,
 "messages": [{"role": "user", "content": "Message: Order D7702 is three days late."}],
 "output_config": {"format": {"type": "json_schema", "schema": SCHEMA}}}

OpenAI, POST /v1/responses
{"model": "<a model id>",
 "input": "Message: Order D7702 is three days late.",
 "text": {"format": {"type": "json_schema", "name": "ticket", "strict": true, "schema": SCHEMA}}}
```

Whichever you use, the code that reads the reply has the same four steps. Where the text and the stop reason sit in the response is in [Your first API call](#/l/8-building/first-api-call).

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="Four checks on a structured reply, in order: the stop reason, then parse, then validate against the schema, then your business rules.">
  <text x="12" y="30" font-size="19">1. stop reason says finished?</text>
  <text x="300" y="30" font-size="15" class="soft">else: no data</text>
  <text x="12" y="70" font-size="19">2. json.loads</text>
  <text x="12" y="110" font-size="19">3. fits the schema?</text>
  <text x="300" y="110" font-size="15" class="soft">keep the validator</text>
  <text x="12" y="150" font-size="19">4. your own rules</text>
  <text x="200" y="150" font-size="15" class="soft">does order K2210 exist?</text>
  <path class="ink hl" d="M10 158 Q80 164 156 157"/>
  <text x="12" y="182" font-size="15" class="soft">the grammar only helps with 2 and 3</text>
</svg>
</figure>

### What a schema does to "this is not a ticket"

A hosted model can decline, and the vendors gave that its own channel: a stop reason or a `refusal` field, outside the schema. Our decoder has no such channel. So what does the grammar do with a text that is not a support message at all? We ran ten.

<py-cell id="m1-off" title="Ten texts that are not support messages" uses="json_runs">
<script type="text/x-python" data-part="starter">
for item, free, forced in zip(OFF, OFF_RUNS["ask"], OFF_RUNS["constrained"]):
    print(item["text"])
    print("   free       :", free["reply"][:64], "" if problem(free["reply"]) is None else "  <- invalid")
    print("   constrained:", forced["reply"], f"  lowest share kept: {min(forced['kept'])}")
</script>
</py-cell>

Free, six of the ten already came back as valid tickets, and four as something else. Under the grammar all ten are valid shipping tickets, two of them with the order number `K2210`.

Asked "Who are you?", the free model answered `"Hugging Face"`. That is not a ticket, and the validator rejects it: an invalid reply was the only signal that something was off. Under the grammar the same question becomes a valid shipping ticket. "Please translate 'good morning' into French" becomes a shipping ticket for order `K2210`, at a step where the model had given the allowed tokens less than 0.1% of its probability.

So a grammar removes a signal as well as an error. OpenAI's guide says it of its own models: "The model will always try to adhere to the provided schema, which can result in hallucinations if the input is completely unrelated to the schema." ([[Hallucinations|hallucination]] are made-up content.) The fix is in the schema: give it an honest exit, such as a category `"other"` or a field `"is_support_message": false`, and say in the prompt when to use it. Then test that exit on both sides, as with any rule.

### Two teams, two halves of this lesson

Read the first problem and decide what you would do before you open the answer.

<wild-card id="linkedin-defensive-yaml-parser" ask></wild-card>

<wild-card id="microsoft-valid-json-zero-contract"></wild-card>

**What to do with this as an engineer**

1. If your vendor offers schema-constrained output, use it for anything a program reads. It removes a whole class of failures for the price of a schema.
2. Give every field that can be absent an explicit "none": `null`, `"other"`, `"unknown"`.
3. Read the stop reason before you parse. Budget the output limit for the longest reply you expect, not the typical one.
4. Keep the validator, and add the rules a schema cannot hold: does this order exist, is this date in the future.
5. Measure the values on labelled inputs. "100% valid" is a statement about the grammar.

## Go deeper

### Where the comparison with a type checker stops

You know the split between shape and truth from typed languages. A schema is a type. A type checker proves that a function returns an `int`, not that it is the right `int`, which is why you also write tests.

The comparison stops in three places. A type checker rejects a program and leaves it unchanged. A grammar never rejects: it steers. When the model wanted `"suspension"` and the grammar allowed only four categories, the model was moved onto another path, and every later token was predicted from text it would not have chosen. A type error also stops at compile time, before anything runs. A grammar acts while the output is being produced, so it can leave you with half an object. And a type is checked for free, while a schema changes the prompt and costs a compile step on the first request.

### The grammar as a state machine

The toy's `fits` compares the text with a list of every valid output. A real schema has too many valid outputs to list: an order number alone has 260,000. A real [[grammar|output-grammar]] is a program that reads one character at a time and keeps a state: what is still required. For a schema with no recursion, as here, it can be a state machine.

The recording used one small enough to read in full. A grammar is a tree made of four parts: `lit("abc")` for fixed text, `cls("0123456789")` for one character from a set, `seq(a, b, …)` for one part after another, and `alt(a, b, …)` for a choice. One function, `step(node, ch)`, answers: after reading the character `ch`, what is still required? It returns the rest of the grammar, or `None` if `ch` is not allowed here. `EPS` means nothing more is required.

<py-cell id="d1-step" title="Exercise · one character at a time" uses="json_runs">
<script type="text/x-python" data-part="starter">
def step(node, ch):
    kind = node[0]
    if kind == "eps":
        return None                                    # nothing more may come
    if kind == "lit":                                  # node[1] is the text still required, such as "true"
        return ____                 # lit: the rest of the text if ch is its first character, else None
    if kind == "cls":                                  # node[1] is the set of characters, such as "0123456789"
        return ____                 # cls: EPS if ch is in the set, else None
    if kind == "seq":
        rest = step(node[1], ch)
        return None if rest is None else seq(rest, *node[2:])
    left = [r for r in (step(option, ch) for option in node[1:]) if r is not None]     # alt: keep the options that survive
    return alt(*left) if left else None

def feed(node, text):
    for ch in text:
        if node is None:
            return None
        node = step(node, ch)
    return node

value = alt(lit("true"), lit("false"))
print(feed(value, "t"), feed(value, "tru"), feed(value, "true") == EPS, feed(value, "y"))
print(all(feed(GRAMMAR, r) == EPS for p in RUNS for r in replies(p, "constrained")))
</script>
<script type="text/x-python" data-part="solution">
def step(node, ch):
    kind = node[0]
    if kind == "eps":
        return None                                    # nothing more may come
    if kind == "lit":                                  # node[1] is the text still required, such as "true"
        return lit(node[1][1:]) if node[1][0] == ch else None   # the rest, if ch is the first character
    if kind == "cls":                                  # node[1] is the set of characters, such as "0123456789"
        return EPS if ch in node[1] else None          # EPS if ch is in the set
    if kind == "seq":
        rest = step(node[1], ch)
        return None if rest is None else seq(rest, *node[2:])
    left = [r for r in (step(option, ch) for option in node[1:]) if r is not None]     # alt: keep the options that survive
    return alt(*left) if left else None

def feed(node, text):
    for ch in text:
        if node is None:
            return None
        node = step(node, ch)
    return node

value = alt(lit("true"), lit("false"))
print(feed(value, "t"), feed(value, "tru"), feed(value, "true") == EPS, feed(value, "y"))
print(all(feed(GRAMMAR, r) == EPS for p in RUNS for r in replies(p, "constrained")))
</script>
<script type="text/x-python" data-part="check">
_v = alt(lit("true"), lit("false"))
assert step(lit("true"), "t") == ("lit", "rue"), f"After reading t, the literal true still needs rue. You returned {step(lit('true'), 't')!r}. Return lit(node[1][1:]), which is the text without its first character."
assert step(lit("true"), "x") is None, "A literal that starts with t must refuse x: return None."
assert step(lit("true"), "r") is None, "The literal true accepted r as its next character. r is in the word, but it is not the first character. Test node[1][0] == ch, not ch in node[1]."
assert step(lit("e"), "e") == EPS, f"When the last character of a literal is read, nothing more is needed: EPS. You returned {step(lit('e'), 'e')!r}. Call the helper lit(node[1][1:]), which turns an empty text into EPS. Do not build the tuple (\"lit\", …) yourself."
assert step(cls("0123456789"), "7") == EPS, f"A character class takes exactly one character. After it, nothing more is needed: EPS. You returned {step(cls('0123456789'), '7')!r}. step must return a grammar node or None, never True or False."
assert step(cls("0123456789"), "x") is None, "A digit class must refuse x. Check `ch in node[1]`."
assert feed(_v, "true") == EPS and feed(_v, "false") == EPS and feed(_v, "tr") is not None and feed(_v, "y") is None, "For alt(lit('true'), lit('false')): true and false should be accepted whole, tr should be a valid start, and y should be refused. Check both gaps against the two hints."
assert feed(GRAMMAR, '{"category": "bug", "order_id": "A1234", "urgent": true}') == EPS, "The full grammar should accept a valid ticket."
assert feed(GRAMMAR, '{"category": "bug", "order_id": "A123x') is None, "The full grammar should refuse a letter where a digit must come."
assert all(feed(GRAMMAR, r) == EPS for p in RUNS for r in replies(p, "constrained")), "All 200 recorded constrained replies should be accepted by the grammar."
</script>
<div data-hint>For a literal: <code>lit(node[1][1:]) if node[1][0] == ch else None</code>.</div>
<div data-hint>For a class: <code>EPS if ch in node[1] else None</code>.</div>
<div data-hint>If Python says <code>TypeError: 'bool' object is not subscriptable</code>: <code>step</code> returned <code>True</code> or <code>False</code> somewhere, and the next call tried to read it as a grammar node. Return <code>EPS</code> or <code>None</code>. If it says <code>IndexError: string index out of range</code>: a literal with no text left was built by hand. Use <code>lit(…)</code>, which returns <code>EPS</code> for an empty text.</div>
</py-cell>

The last line of output checks all 200 recorded constrained replies against the grammar with your `step`. This technique has a name, the derivative of a grammar. Faster decoders work this out ahead of time and cache it. The idea is the same: a current state, and a rule for what each next character does to it.

### Tokens are not characters

A grammar speaks in characters, and a model picks tokens. The mask has to connect the two: a token is allowed when *all* of its characters can be read from the current state, one after another.

The small model knows 49,152 tokens, and the decoder tested every one of them at every step. Look at what the model actually used:

<py-cell id="d1b-tokens" title="The tokens of one reply" uses="json_runs">
<script type="text/x-python" data-part="starter">
run = RUNS["turns"]["constrained"][3]
print(INPUTS[3]["text"])
print(run["tokens"])
print(len(run["tokens"]), "tokens for", len(run["reply"]), "characters")
</script>
</py-cell>

Three things in that list matter in production.

- **A token can cross a boundary of the grammar.** `",` closes a string and starts the next pair in one token. `{"` opens the object and the first key. A mask that only knew "a string ends here" would wrongly forbid them.
- **A word is cut where the tokenizer cuts it.** `shipping` is `sh` then `ipping`. After `sh` the only letters the grammar allows are `ipping`, and the model took them as one token. Had the tokenizer no way to spell an allowed word, the model could not write it.
- **Each digit is one token here.** So an order number costs five tokens, and that is why the replies with one were the ones the limit cut.

Testing every token at every step is slow. Willard and Louf (2023) describe the standard fix: treat the grammar as a state machine and build, once, an index from each state to the tokens allowed in it. Vendors also do work up front: both say the first request with a new schema is slower because the schema is processed. Their pages do not say they build this index. OpenAI says it uses a context-free grammar instead, a kind of grammar that can also describe nesting to any depth.

### How hard did the grammar push?

For every step of every constrained run, the recording stores `kept`: the share of its own probability that the model had put on the allowed tokens. A share near 1 means the grammar agreed with the model. A share near 0 means the model wanted something else and was overruled.

**Try it on the toy first.** Go back to the box in Play and pick the model **unwilling**: grammar off, then on. With the grammar off this toy writes `Sorry.` and stops. With it on, the same toy writes `{"urgent": false}`. At the first step it had given the one allowed token, `{"`, a share of 0.05: it wanted `Sorry` with 0.95 and was overruled. A refusal became a confident value, and nothing in the output shows it.

<py-cell id="d2-forced" title="Exercise · the steps where the model was overruled" uses="json_runs">
<script type="text/x-python" data-part="starter">
def forced(run, threshold=0.5):
    """(step, token taken, token the model wanted) for each step where the allowed tokens had less than `threshold`."""
    return [(i, run["tokens"][i], run["wanted"].get(i)) for i, share in enumerate(run["kept"]) if ____]

for prompt in ["plain", "turns"]:
    runs = RUNS[prompt]["constrained"]
    print(prompt, "runs with at least one forced step:", sum(1 for run in runs if forced(run)), "of 100")
print(forced(RUNS["plain"]["constrained"][0]))
print(forced(RUNS["turns"]["constrained"][5]), replies("turns", "ask")[5])
</script>
<script type="text/x-python" data-part="solution">
def forced(run, threshold=0.5):
    """(step, token taken, token the model wanted) for each step where the allowed tokens had less than `threshold`."""
    return [(i, run["tokens"][i], run["wanted"].get(i)) for i, share in enumerate(run["kept"]) if share < threshold]

for prompt in ["plain", "turns"]:
    runs = RUNS[prompt]["constrained"]
    print(prompt, "runs with at least one forced step:", sum(1 for run in runs if forced(run)), "of 100")
print(forced(RUNS["plain"]["constrained"][0]))
print(forced(RUNS["turns"]["constrained"][5]), replies("turns", "ask")[5])
</script>
<script type="text/x-python" data-part="check">
_r = RUNS["plain"]["constrained"][0]
assert len(forced(_r)) != 23, "You kept the steps where the share was ABOVE the threshold. A forced step is one where the allowed tokens had little: share < threshold."
assert forced(_r) == [(0, "{", None), (1, '"', "\n "), (25, "}", ","), (26, "<end>", "\n")], f"For the first plain run, four steps are under 0.5: steps 0, 1, 25 and 26. Yours has {len(forced(_r))}, starting with {forced(_r)[:3]}. Compare each share with the threshold: share < threshold"
assert forced(_r, 0.01) == [(1, '"', "\n ")], "forced must use its threshold argument, not the number 0.5."
assert 0 not in [x[0] for x in forced(_r, _r["kept"][0])], f"Step 0 has a share of exactly {_r['kept'][0]}. With that number as the threshold it is not under the threshold, and yours kept it. Use <, not <=."
assert sum(1 for run in RUNS["turns"]["constrained"] if forced(run)) == 4, "With the turns prompt, 4 of the 100 runs have a forced step."
</script>
<div data-hint>A step is forced when its share is under the threshold: <code>share &lt; threshold</code>.</div>
</py-cell>

Call a step forced when its share is under 0.5, a line we chose. With the `plain` prompt every one of the 100 runs was forced, twice in the same places. After `{` the model wanted a line break, and the grammar made it write `"`. After `false` or `true` the model wanted `,` to go on with keys nobody asked for, and the grammar made it write `}`. The free runs show where it was heading: `"delete_account": true`, `"replies_count": 0`, `"discount_code": "123456"`.

With the `turns` prompt only 4 of 100 runs were forced at all. The model already meant to write the format, and the grammar had little to do. Run 5 is the reply that said `"suspension"` when free. The model wrote `s`, wanted `usp`, and was moved to `hip`, at a step where all the allowed tokens together had 0.1% of its probability. The result is `"shipping"`, which is the right answer here. The grammar did not know that. Of four allowed words, only one starts with `s`. Two of the three replies the grammar repaired came out fully right, and that is the whole of the move from 7 right to 9.

That is the evidence behind a common piece of advice: **ask for the format in the prompt even when a grammar enforces it.** A grammar that seldom has to overrule the model is working with the model's own best guess. One that overrules it at every step is building an answer out of second choices. In this recording the prompt that needed less forcing got 9 right and the other 3. That is one model and one run of each, so treat it as a direction to test.

Whether forcing a format lowers the quality of the content, on strong models and real tasks, is argued over. Tam and colleagues (2024) report "a significant decline in LLMs reasoning abilities under format restrictions" on the models they tested. It is one study of 2024 models, and vendors have changed their systems since. The team behind the Outlines library, which builds structured generation tools, [reran some of those tasks](https://blog.dottxt.ai/say-what-you-mean.html) and reports the opposite: "our results did not match those found in the paper". A cautious design follows from it anyway: let the model reason in free text first, and constrain only the final answer. Anthropic's page describes this arrangement for its own API: the schema "applies only to Claude’s direct output, not to tool calls, tool results, or thinking. Claude can think freely and still produce structured output in the final response." <claim-tag kind="documented"></claim-tag>

### A larger model, on another machine

The same 200 requests, ask only, went to SmolLM2-1.7B-Instruct (1.7 billion weights) on a GitHub Actions runner, a server CPU. The small model's recording was made in a desktop browser. Another machine, so its own table.

| Prompt | Way | Invalid | Valid, a value wrong | All right |
|---|---|---|---|---|
| plain | ask | 0 | 76 | 24 |
| turns | ask | 1 | 67 | 32 |

One invalid reply in 200: little left for a retry or a grammar to fix. At least two replies in three are still wrong. There is no constrain row: our mask exists only in the browser setup that made the first recording. So every constrained number on this page is the small model's. Compare the two tables only roughly, because a runner and a browser do not give exactly the same replies.

<py-cell id="d2c-runner" title="The larger model, on a runner" uses="json_runs">
<script type="text/x-python" data-part="starter">
print(RUNNER_MODEL["name"], "on", RUNNER_MODEL["machine"])
for prompt in ["plain", "turns"]:
    texts = [run["reply"] for run in RUNNER[prompt]["ask"]]
    print(f"{prompt:6} ask {count(texts)}")
    for item, text in zip(INPUTS, texts):
        if problem(text):
            print("   ", item["text"], "->", text, "|", problem(text))
</script>
</py-cell>

### Why the retries fixed nothing, and when they do

<py-cell id="d2b-retry" title="What the retries wrote" uses="json_runs">
<script type="text/x-python" data-part="starter">
for prompt in ["plain", "turns"]:
    runs = [run for run in RUNS[prompt]["retry"] if len(run["attempts"]) > 1]
    same = sum(1 for run in runs if all(a["reply"] == run["attempts"][0]["reply"] for a in run["attempts"]))
    fixed = sum(1 for run in runs if run["attempts"][-1]["error"] is None)
    out = sum(a["out"] for run in RUNS[prompt]["retry"] for a in run["attempts"])
    print(f"{prompt}: {len(runs)} replies were retried, {fixed} fixed, {same} gave the same reply three times. Output tokens: {out}")

for run in RUNS["turns"]["retry"]:
    if len(run["attempts"]) > 1:
        print([a["reply"] for a in run["attempts"]])
</script>
</py-cell>

On the `plain` prompt, 68 of the 100 messages got the same invalid reply three times. The retries tripled the calls, and the output tokens went from 4,707 to 14,054. On the `turns` prompt two of the three failures repeated word for word. The third changed its answer and stayed invalid.

Two reasons, and neither is a law about retries.

1. **The decoding was greedy.** The same input gives the same output, so only the added error message could change anything.
2. **This model made no use of the error message.** A stronger model may. Whether yours does is something you measure.

The larger model could not settle it either, for the opposite reason. On the runner, a different machine from the browser that recorded the small model, SmolLM2-1.7B-Instruct gave one invalid reply in 200: with the `turns` prompt it wrote the category `"urgent"` for a message that says "It is urgent, please help today." We sent the error message back once, on a second runner with a different CPU. The model answered `{"category": "billing", "order_id": null, "urgent": true}`. That reply is valid and still wrong: the message is about a delivery address, so the category is shipping. One failure is too few to test a retry on. We wrote that rule down before the replies came back: under 10 invalid replies, no conclusion. What this recording does show is narrower. For a model that already writes the format, retries are rare and cheap. For one that does not, they are many, costly and, here, useless.

A retry helps when the failure is partly chance. A hosted model usually [[samples|sampling]], which means it picks its tokens with some randomness, so its second try can differ from its first. It also helps when the model can act on the error. It does not help when the failure is systematic: a prompt the model always misreads, or an input the schema cannot express. Anthropic's advice for its `schema_enforcement_failed` stop reason is to send the request once more; if it fails again, to check that prompt and schema ask for the same keys and values; and if they do, to "log the request or send it to a person", because "Sending it again might not help if the input lacks a value that your schema requires or is a case that your schema can’t express."

So a retry needs a limit, a budget, and a plan for when it runs out. [Errors, timeouts and retries](#/l/8-building/errors-and-retries) builds that. [Project: a tiny assistant](#/l/0-start/project-tiny-assistant) has a small loop of the same kind.

### Repair in code

25 of the 100 free `plain` replies were complete JSON with extra keys. Code can drop the extras.

<py-cell id="d3-repair" title="Exercise · drop the keys nobody asked for" uses="json_runs">
<script type="text/x-python" data-part="starter">
KEYS = ["category", "order_id", "urgent"]

def repair(reply):
    """The reply with unknown keys removed, when it is a JSON object. Otherwise the reply unchanged."""
    try:
        data = json.loads(reply)
    except ValueError:
        return reply                                   # not JSON: nothing to repair
    if not isinstance(data, dict):
        return reply
    return json.dumps(____)                            # a dictionary with only the keys in KEYS that the reply has

before = replies("plain", "ask")
after = [repair(r) for r in before]
print("before:", count(before))
print("after: ", count(after))
print(sum(1 for b, a in zip(before, after) if a != b), "replies were changed")
</script>
<script type="text/x-python" data-part="solution">
KEYS = ["category", "order_id", "urgent"]

def repair(reply):
    """The reply with unknown keys removed, when it is a JSON object. Otherwise the reply unchanged."""
    try:
        data = json.loads(reply)
    except ValueError:
        return reply                                   # not JSON: nothing to repair
    if not isinstance(data, dict):
        return reply
    return json.dumps({k: data[k] for k in KEYS if k in data})   # only the wanted keys that the reply has

before = replies("plain", "ask")
after = [repair(r) for r in before]
print("before:", count(before))
print("after: ", count(after))
print(sum(1 for b, a in zip(before, after) if a != b), "replies were changed")
</script>
<script type="text/x-python" data-part="check">
assert repair('{"category": "bug", "order_id": null, "urgent": false, "note": "x"}') == '{"category": "bug", "order_id": null, "urgent": false}', "A reply with one extra key should come back without it. Build {k: data[k] for k in KEYS if k in data}."
try:
    _m = repair('{"category": "bug"}')
except KeyError:
    raise AssertionError("repair crashed on a reply with a key missing. Only copy the keys the reply has: `for k in KEYS if k in data`.")
assert _m == '{"category": "bug"}', "A reply with keys missing must not get them invented. Only copy the keys it has. The validator will then reject it, as it should."
assert repair('{"note": "x", "category": "bug", "order_id": null, "urgent": false}') == '{"category": "bug", "order_id": null, "urgent": false}', "The extra key came first this time, and your repair kept it or dropped a wanted key. Choose the keys by name, not by position: {k: data[k] for k in KEYS if k in data}."
assert repair("Sure! Here you go") == "Sure! Here you go", "A reply that is not JSON comes back unchanged."
assert count([repair(r) for r in replies("plain", "ask")]) == {"invalid": 75, "wrong": 25, "correct": 0}, f"After the repair, 75 are still invalid and 25 are valid. Yours: {count([repair(r) for r in replies('plain', 'ask')])}"
</script>
<div data-hint><code>{k: data[k] for k in KEYS if k in data}</code> copies the wanted keys and skips a missing one.</div>
<div data-hint>If Python says <code>TypeError: Object of type set is not JSON serializable</code>: the braces hold only keys, which makes a set. A dictionary needs <code>key: value</code> pairs, so write <code>k: data[k]</code>.</div>
</py-cell>

25 replies become valid, with no extra call, and all 25 are wrong. The other 75 were cut off at the token limit and are beyond repair. This is the trade the first company story above describes: a repair in code is cheap and fast, and it fixes shape only.

Two rules for repairs. Repair what is safe to guess: extra keys, a code fence around the object, spaces. Never guess a value. And count every repair in your logs. A repair rate that climbs after a model update is an early warning that costs nothing to collect.

### JSON mode is the weaker, older switch

Before schema-constrained output, OpenAI offered [[JSON mode|json-mode]]: the reply is valid JSON, apart from edge cases such as a cut-off, and nothing more. OpenAI's guide puts the difference in one sentence: "While both ensure valid JSON is produced, only Structured Outputs ensure schema adherence."

The three invalid replies of the `turns` prompt show what that leaves open:

```
{"category": "suspension", "order_id": "S4619", "urgent": false}     a category that does not exist
{"category": "shipping", "order_id": "1188", "urgent": false}        an order number without its letter
{"category": "shipping", "order_id": "R7491"}                        a key missing
```

All three are valid JSON. `json.loads` accepts every one, and a JSON mode would have let them through. Only a check against the schema catches them. "It parses" and "it fits the schema" are two different tests, and a cut-off reply fails the first while these fail the second.

### Designing the schema

The schema is a design decision that the model reads. What the vendors' pages and this recording suggest:

- **Required, and nullable.** Both vendors say to keep every property required and allow `null` when the input may lack the value. Anthropic adds a second reason: "Claude might also skip an optional property, even when your input has a value for it." It has a cost on Claude 5.5 and earlier: a request may hold at most 16 parameters with a union type, and a nullable field counts as one.
- **Closed sets as `enum`, with an exit.** An enum removes "suspension". Add `"other"` so that a text that fits nothing has somewhere honest to go. On Claude 5.5 and earlier a value can still come back with different capital letters, so compare without regard to case.
- **No extra keys.** Both vendors require `additionalProperties: false`. The plain prompt shows what a small model does without it.
- **Know what is not enforced.** At Anthropic, `minLength` and `maxLength` are accepted and not enforced, and numeric limits such as `minimum` return an error. A constraint that is silently ignored is worse than one that is refused, so check those in code.
- **Read values by key.** Both vendors say required keys come in schema order. Do not build on that: parse, then look up by name.
- **Small schemas.** Each schema is compiled, and Anthropic reports a compile timeout of 180 seconds for schemas that grow too complex. Its advice for a schema that is too complex includes flattening nested optional fields.
- **The schema is not a secret.** Anthropic notes that schemas are cached apart from messages and do not get the same protection: it says to keep protected health information out of property names, `enum` and `const` values and patterns. Treat other personal data the same way.

### One decoder, twice, and another decoder

Greedy decoding has no random number in it. We ran the `turns` prompt twice with nothing changed:

<py-cell id="d4-again" title="The same 100 requests, a second time" uses="json_runs">
<script type="text/x-python" data-part="starter">
first = [run["reply"] for run in RUNS["turns"]["ask"]]
second = [run["reply"] for run in AGAIN]
print("identical replies:", sum(1 for a, b in zip(first, second) if a == b), "of 100")
</script>
</py-cell>

100 of 100. But an earlier version of our decoder, which computed the same model in a slower way, without the cache that reuses work from earlier tokens, gave a different reply for 5 of the 100 messages. In four of them the order number changed, three times between `K2210` and `null`. On these 100 requests that decoder counts 4 invalid, 88 wrong and 8 right, where the recorded one counts 3, 90 and 7. The model, the weights, the prompt and the rule were the same. The arithmetic ran in a different order, and a near tie fell the other way.

So do not assume that [[temperature]] 0, the setting that asks for the most likely token every time, gives the same reply across libraries or versions. If a downstream system depends on a field being the same every time, store the reply. Do not regenerate it.

### Tool calling is the same machinery

A tool call is structured output with a different destination: JSON arguments for one of your functions. The same grammar step can enforce them. Anthropic calls this strict tool use and says it "uses the same grammar pipeline". Everything in this lesson applies to it: arguments that fit the schema can still be the wrong arguments. [Tool calling](#/l/8-building/tool-calling) is the next lesson.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| `JSONDecodeError` on a few replies, more often on long inputs | The reply was cut off at the output limit | Log the stop reason next to every parse error. Raise the limit: Anthropic suggests "about twice the output you expect, including thinking" |
| A field holds a plausible value that is in no input | The schema has no "none" for that field | Make it nullable or add an exit value. Search your data for the values in your prompt's examples |
| Parse errors only for certain users or topics | Refusals: the reply is a refusal message, not data | Check for the refusal signal before parsing: a stop reason at Anthropic, a `refusal` field at OpenAI |
| Everything parses and the dashboard is wrong | Valid values that are false | Score a labelled sample by field. A parser cannot find this |
| A length or range limit in the schema is ignored | The keyword is accepted and not enforced | Read the vendor's list of supported keywords. Enforce the rest in your validator |
| The first request after a deploy is slow | A new or changed schema is being compiled | Compare latency of the first and later requests. On models later than Claude 5.5, a changed `description` counts too, and Anthropic says a compile can happen again with the same schema. On 5.5 and earlier, changing only descriptions does not recompile |
| 429 errors that mention schema compilation | Many different schemas sent in a short time | Reuse schemas. Do not build a new one per request |
| Retries double the bill and fix little | The failure is systematic | Count how often a retry returns the same reply. Fix the prompt or the schema |
| Non-tickets come back as tidy tickets | The grammar removed the only signal | Add an exit to the schema and test inputs that should take it |
| Keys arrive in an order your code did not expect | Code that reads by position | Parse and read by key |

### In production

- **The schema lives in code, next to the type it feeds.** OpenAI recommends generating the schema from your types, or checking in CI that the two have not drifted apart.
- **Log four things per reply**: the stop reason, whether it parsed, whether it validated, and whether a repair or a retry was needed. The four rates are your dashboard. Shape failures should be near zero with a grammar. If they are not, look at stop reasons first.
- **Watch the values with an eval, not a parser.** A weekly labelled sample, scored per field, is the only thing that would have shown the 91 wrong replies in this recording.
- **Decide what happens when there is no valid data.** Retry once, use a default, or route to a person. Do not pass half an object on.
- **A schema change is a deploy.** It changes the prompt, the compiled grammar and the code that reads the result. Version it with the prompt.

### Harder exercises

1. Write `cut_rate(limit)`: the share of the 100 `turns` constrained replies that are invalid at that limit. Print it for limits 15 to 27. At which limit does it first reach 0? Explain the plateau between 20 and 24 from the token lists.
2. Per field: write `field_accuracy(replies_)`, which returns for each of the three keys how many valid replies have that key right. Run it on both constrained rows. Which field does each prompt get right most often, and what trivial rule ("always answer X") would match the model on it?
3. Add a third toy model to `TOY` whose favourite first token is `{"` and whose favourite value is ` false`. Predict the `kept` share at every step with the grammar on. Then run `generate` from the library, which records it, and compare.
4. Extend the grammar: add `"other"` to the categories in a copy of `GRAMMAR`, using `alt`. Check with `feed` that a ticket with `"other"` is accepted by your grammar and rejected by the original.
5. The repair in this lesson drops unknown keys. Write a second repair that removes a Markdown code fence around the object. Does it change any reply in this recording? Whatever you find, say why the answer could differ for a hosted model.
6. With a key of your own, outside this page: send this lesson's schema and five messages without an order number to a hosted model with structured output on, once with a nullable `order_id` and once without. We did not run this, so there is no answer here to compare with.

### Interview questions

**Your service asks a model for JSON, and one reply in a few hundred fails to parse. What do you do?**
Find out which kind of failure it is before choosing a fix. Log the stop reason: a cut-off and a refusal both produce text that does not parse, and neither is fixed by better wording. If the model simply wrote a wrong shape, turn on schema-constrained output if the vendor has it. Keep a validator either way, and decide what the caller gets when there is no valid data.

**Structured output is on. A teammate wants to delete the validation code. Do you agree?**
No. The guarantee covers replies that finished normally, and even there vendors document exceptions, such as capital letters in enum values on some Claude models. A cut-off, a refusal, or the vendor's rare "could not match" response can still give text that does not fit. Some schema keywords are accepted and not enforced. And business rules, such as "this order exists", were never in the schema. The validator gets shorter. It does not go away.

**How does schema-constrained decoding work?**
The schema is compiled into a grammar. At each step the model produces a probability for every token. Tokens whose text would take the output outside the grammar are set to probability zero, and the pick is made among the rest. The end token is allowed only when the output is complete. So a finished reply fits the grammar. A vendor's feature has documented exceptions, so keep the validator.

**All outputs are valid against the schema. Does that mean the feature works?**
It means the grammar works. Whether the values are right is a separate measurement on labelled inputs. In this lesson's recording a small model produced 100 valid replies of which 9 were right. A team at Microsoft reported 100% valid JSON and 0% meeting their data contract.

**When would you retry, and when not?**
Retry when the failure is partly chance, with a limit and a budget, and ideally with the error in the request. Do not expect a retry to fix a systematic failure: the same prompt and the same input tend to fail the same way. Measure how often the second attempt differs from the first. If it rarely does, fix the prompt or the schema.

**What is the risk of making every field required and non-null?**
The model must write something, so when the input has no value it invents one, and the invented value passes validation. Use required and nullable, or an explicit "unknown", and tell the model in the prompt when to use it.

**Why might a constrained model give worse answers than a free one?**
The grammar can force a token the model rated as unlikely, and everything after it is predicted from text the model would not have written. If the model already intends to produce the format, the grammar rarely intervenes. So ask for the format in the prompt too, and let the model reason outside the constrained part.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

In one sentence each: what does a grammar do at every step of generation, and what does it not guarantee?

<div slot="answer">

At every step it gives probability zero to each token that would take the text outside the format, scales the rest up to add up to 1, and lets the loop pick among them. It guarantees the shape of a reply that finishes. It does not guarantee that the values are true, or that the reply finishes: a token limit or a refusal can end it early.

</div>
</recall-q>
<recall-q id="r2" answer="0 invalid, 9 correct, 91 valid but wrong">

In this lesson's recording, a small model wrote 100 replies under a grammar. How many were invalid, and how many had all three values right?

<div slot="answer">

0 invalid and 9 right. The other 91 were valid and wrong. Without the grammar, the same prompt gave 3 invalid and 7 right. One small model, one run of each.

</div>
</recall-q>
<recall-q id="r3">

A schema requires `order_id` to be a string that looks like an order number. What happens for a message with no order number, and what is the fix?

<div slot="answer">

The model has to write an order number, so it invents one. In the recording all 40 such messages got `K2210`, copied from an example in the prompt. The value passes validation. The fix: keep the field required and allow `null`, or another explicit "none", and say in the prompt when to use it. It makes the honest answer possible, not certain.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-structured-outputs,anthropic-structured-outputs-troubleshooting,anthropic-structured-outputs-schema-rules,anthropic-structured-outputs-earlier-models,openai-structured-outputs-guide,openai-structured-outputs-announcement,llamacpp-gbnf-guide,willard-louf-guided-generation,tam-let-me-speak-freely,dottxt-say-what-you-mean,anthropic-stop-reasons,smollm2-135m-instruct-card"></res-list>
