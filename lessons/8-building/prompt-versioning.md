---
id: 8-building/prompt-versioning
title: Prompts are code: versioning
build: A prompt registry with content ids, templates and a changelog, where a recorded eval decides whether the production label may move.
minutes: 20
moving: true
checked: 2026-12-25
review_after: 2027-01-24
needs: ["prompt-eval-set", "eval-basics"]
widget: prompt-versioning
sources:
  - Chip Huyen, AI Engineering (O'Reilly Media, 2025), table of contents, chapter 5, "Organize and Version Prompts" | https://github.com/chiphuyen/aie-book/blob/main/ToC.md | opened 2026-12-25
  - OpenAI, Prompt engineering | https://developers.openai.com/api/docs/guides/prompt-engineering | opened 2026-12-25
  - OpenAI, Migrate from prompt objects | https://developers.openai.com/api/docs/guides/prompting/migrate-from-prompt-object | opened 2026-12-25
  - OpenAI, Deprecations | https://developers.openai.com/api/docs/deprecations | opened 2026-12-25
  - OpenAI, GPT-6 Luna | https://developers.openai.com/api/docs/models/gpt-6-luna | opened 2026-12-25
  - Anthropic, Model IDs and versioning | https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions | opened 2026-12-25
  - Anthropic, Model deprecations | https://platform.claude.com/docs/en/about-claude/model-deprecations | opened 2026-12-25
  - Anthropic, Prompt caching | https://platform.claude.com/docs/en/build-with-claude/prompt-caching | opened 2026-12-25
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-25
  - Langfuse, Prompt version control | https://langfuse.com/docs/prompt-management/features/prompt-version-control | opened 2026-12-25
  - Langfuse, Prompt management overview | https://langfuse.com/docs/prompt-management/overview | opened 2026-12-25
  - MLflow, Prompt Registry | https://mlflow.org/docs/latest/genai/prompt-registry/ | opened 2026-12-25
  - Anthropic, An update on recent Claude Code quality reports | https://www.anthropic.com/research/april-23-postmortem | 2026-04-23
  - xAI, statement on the Grok response bot incident (post on X) | https://x.com/SpaceXSI/status/1923183620606619649 | 2025-05-16
  - xAI, grok-prompts repository | https://github.com/xai-org/grok-prompts | opened 2026-12-25
---

You know how to version code: a repository, reviewed diffs, CI, a rollback. A [[prompt]] should get all of that, and this lesson spends one paragraph on it. The rest is about what git cannot see. You build a small [[registry|prompt-registry]] that gives every prompt version an id computed from its content, keeps a changelog, lets an [[eval]] decide whether a release may happen, and stamps every reply with the version that made it.

### What runs on this page

- **The replies are a recording of real models.** The makers of this site ran three small open models of the SmolLM2 family in a desktop browser on 25 December 2026, on six fixed inputs, always taking the most likely next [[token]]. All three are far weaker than Claude or GPT.
- **The ids, the gate and the logs are computed by your code.** No model runs here. A version with no recording is shown as "not evaluated".
- **The task and its six inputs** come from the lesson before this one. A card in Play explains them.

## Predict

A prompt that writes a title for a bug report passes on 5 of 6 test inputs, on a model with 1.7 billion [[weights]]. To save money, a teammate changes one field of the request, `model`, to a smaller model of the same family. The prompt stays the same, byte for byte. `git diff` on the prompt file prints nothing.

<predict-q id="p-model" kind="number" answer="0">

How many of the 6 pass now?

<div slot="reveal">

**0 of 6.** The smaller model, with 360 million weights, mostly copied the bug report back instead of writing a title. This is a recording of one run, and the difference is not small: every input that passed now fails.

The history of the prompt file shows no change. So "the version of the prompt" cannot mean "the version of the text".

</div>
</predict-q>

## Play

This is what you will build. The board holds one prompt, `bug-title`, with four registered versions, **#0** to **#3**. Each has an id, a note and an eval result. A label, `production`, points at #3. The **Candidate** box holds the next edit, not registered yet.

<catch-up id="prompt-eval-set">

In this lesson: the eval result of a version is how many of the six recorded replies pass all five checks, with the list of inputs that failed. Version #3 passes 5 of 6 and fails `thanks`.

</catch-up>

Four things to try, in order:

1. Read the candidate's **id**. Type one space at the end of its template. The id changes, and the result becomes "not evaluated". Delete the space and both come back.
2. Write a note, press **Register**, then **Promote**. The label moves to #4. Now press **#5** to load the next edit, register it, and try to promote it. Read why the gate refuses. Keep this order: a version's number is the order in which it was registered.
3. Press **#3**, then change only the **model** to the 360M one. The text is the same. Read the id and the result.
4. Press **Send the six reports**, then **Roll back**, then send again. Each line of the request log shows one reply, its five checks, and the id of the version that wrote it. Find the two ids.

<prompt-registry id="reg"></prompt-registry>

The player shows one release slowly, for whatever the Candidate box holds. It stops twice to ask you a question.

<flow-player flow="prompt-release" input-from="#reg" title="One candidate, from text to production"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 232" role="img" aria-label="A common mistake, crossed out: a version is the text of the prompt. The right version: a version is the text, the model and the settings together, hashed into one id.">
  <text x="10" y="30" font-size="20">version = the text</text>
  <path class="ink no" d="M6 26 L196 18"/>
  <text x="206" y="30" font-size="16" class="soft">no</text>
  <path class="ink" d="M40 42 L40 62 M33 54 L40 64 L47 54"/>
  <text x="10" y="92" font-size="19">text</text>
  <text x="10" y="120" font-size="19">+ model</text>
  <text x="10" y="148" font-size="19">+ settings</text>
  <path class="ink" d="M116 84 Q150 112 116 142"/>
  <path class="ink" d="M140 112 L176 112 M168 105 L178 112 L168 119"/>
  <text x="186" y="118" font-size="19">one id</text>
  <path class="ink hl" d="M184 126 Q220 132 252 125"/>
  <text x="10" y="192" font-size="15" class="soft">change any of the three:</text>
  <text x="10" y="214" font-size="15" class="soft">a new id, and no eval result yet</text>
</svg>
</figure>

Most of what you do for code carries over unchanged: the prompt lives in the repository, a change is a reviewed diff, CI runs the eval, and a bad release is rolled back. Four things are different.

**1. The text is one third of the version.** What you send that decides a reply is three things together: the [[template|prompt-template]] (the prompt with a hole for the customer's text), the model, and the settings. So the thing you version is the bundle of all three. Its id is a [[fingerprint]]: a hash of its content.

| Template | Model | Id | Recorded result |
|---|---|---|---|
| #3 | 1.7B | `4cace8dd2b` | 5 of 6 |
| #3 | 360M | `725677f5ff` | 0 of 6 |
| #3 and one space at the end | 1.7B | `7bbbec5648` | nobody ran it |

Look at the third row: you made it in Play. A model reads tokens, and a space changes them. It may change no reply, or one. The recording holds no run with the space, so the honest answer is "not evaluated", and an unknown version must not ship on another version's score. A hash gives you that rule for free: different content, different id, no result attached.

**2. A result is a measurement, not a proof.** A unit test that passes will pass again tomorrow. An eval result is one run on a few inputs, here six. OpenAI's guide says it plainly: "the content generated from a model is non-deterministic". So the result is stored on the version, with its size and the inputs that failed, and it belongs to that id only.

<catch-up id="eval-basics">

In this lesson: the examples are six customer texts, the check is five small functions that must all pass, and the pass rate of version #3 is 5 of 6.

</catch-up>

**3. A release moves a label.** Versions are [[immutable]]: once registered, never edited. A [[label|release-label]] such as `production` points at one of them. To release is to move the label. To [[roll back|rollback]] is to move it back, with no build and no model call. This is a feature flag, with one catch: a flag flipped outside CI also skips the eval. So the check sits on the label itself. That check is the [[gate|release-gate]].

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="Five version boxes in a row, numbered 0 to 4. They never change. An arrow labelled production points at number 3, and a dashed arrow shows it moving to number 4 through a gate. Only the arrow moves.">
  <g class="ink">
    <rect x="14" y="70" width="62" height="40" rx="6"/><rect x="96" y="70" width="62" height="40" rx="6"/><rect x="178" y="70" width="62" height="40" rx="6"/><rect x="260" y="70" width="62" height="40" rx="6"/><rect x="342" y="70" width="62" height="40" rx="6"/>
  </g>
  <text x="36" y="97" font-size="18">#0</text><text x="118" y="97" font-size="18">#1</text><text x="200" y="97" font-size="18">#2</text><text x="282" y="97" font-size="18">#3</text><text x="364" y="97" font-size="18">#4</text>
  <text x="14" y="136" font-size="15" class="soft">these never change</text>
  <text x="232" y="24" font-size="19">production</text>
  <path class="ink hl" d="M290 32 L290 62 M283 54 L290 64 L297 54"/>
  <path class="ink" d="M306 40 Q340 30 368 58 M358 54 L370 60 L368 46" stroke-dasharray="5 4"/>
  <text x="346" y="30" font-size="15" class="soft">gate</text>
  <text x="250" y="136" font-size="15" class="soft">only the arrow moves</text>
</svg>
</figure>

**4. Old versions stay alive in your data.** When you roll back code, the old binary stops running. When you roll back a prompt, its replies also go back into the model: they stay in your logs, and in stored conversations that the next request sends back. So every reply is stamped with the id that made it. Without the stamp you cannot say which replies to distrust.

## Code along

Three steps. Each cell has gaps marked `____`. Replace them and press **Run**.

Already loaded: `TEMPLATES["v0"]` to `TEMPLATES["v5"]`, the six edits of the title prompt. Each ends with `{{text}}`, the hole for the customer's text. `BIG` and `SMALL` are the names of the 1.7B and 360M models. `SETTINGS` is `{"decoding": "greedy", "max_new_tokens": 40}`.

The registry itself is a dictionary, and `register` is supplied: it computes the id and stores the version under it, with a note and with `"eval": None`. If that id is already stored, it returns the stored version and changes nothing. Writing it is the first exercise in Go deeper.

### Step 1: one id for everything that decides the reply

Write the three parts as one string, always in the same way, and hash it. `json.dumps` does the writing.

<py-cell id="s1-fingerprint" title="Step 1 · fingerprint" uses="prompt_runs,prompt_registry">
<script type="text/x-python" data-part="starter">
import hashlib, json

def fingerprint(template, model, settings):
    blob = json.dumps({"template": template, ____: ____, "settings": settings},
                      sort_keys=____, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(blob.encode("utf-8")).hexdigest()[:10]      # 10 hex digits are enough to tell versions apart

text = TEMPLATES["v3"]
print(fingerprint(text, BIG, SETTINGS), "#3, the version that passed 5 of 6")
print(fingerprint(text + " ", BIG, SETTINGS), "one space added at the end")
print(fingerprint(text, SMALL, SETTINGS), "same text, smaller model")
print(fingerprint(text, BIG, {"max_new_tokens": 40, "decoding": "greedy"}), "same settings, typed in another order")
</script>
<script type="text/x-python" data-part="solution">
import hashlib, json

def fingerprint(template, model, settings):
    blob = json.dumps({"template": template, "model": model, "settings": settings},
                      sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(blob.encode("utf-8")).hexdigest()[:10]      # 10 hex digits are enough to tell versions apart

text = TEMPLATES["v3"]
print(fingerprint(text, BIG, SETTINGS), "#3, the version that passed 5 of 6")
print(fingerprint(text + " ", BIG, SETTINGS), "one space added at the end")
print(fingerprint(text, SMALL, SETTINGS), "same text, smaller model")
print(fingerprint(text, BIG, {"max_new_tokens": 40, "decoding": "greedy"}), "same settings, typed in another order")
</script>
<script type="text/x-python" data-part="check">
_t = TEMPLATES["v3"]
_a = fingerprint(_t, BIG, SETTINGS)
assert isinstance(_a, str) and len(_a) == 10, f"fingerprint should return 10 hex digits. You returned {_a!r}."
assert _a != fingerprint(_t, SMALL, SETTINGS), "The same text on another model got the same id. The model must be inside the hashed string: add the key \"model\" with the value model."
assert fingerprint(_t, "model-x", SETTINGS) != fingerprint(_t, "model-y", SETTINGS), "Two different models got the same id. Use the function's argument `model` as the value, not the name BIG or SMALL."
assert _a == fingerprint(_t, BIG, {"max_new_tokens": 40, "decoding": "greedy"}), "The same settings typed in another order got another id. A dictionary keeps the order it was written in, so the string differs. Set sort_keys=True."
assert _a != fingerprint(_t + " ", BIG, SETTINGS), "One extra space must give another id."
assert _a == "4cace8dd2b", f"Close: your ids behave correctly, but #3 should be 4cace8dd2b and yours is {_a}. The registry on this page uses the key name \"model\" exactly. Check the spelling of the key."
</script>
<div data-hint>The first gap is a key and its value, like the two around it: <code>"model": model</code>.</div>
<div data-hint><code>sort_keys=True</code> writes the keys in alphabetical order, whatever order they were typed in.</div>
</py-cell>

The first and the last line show the same id. That is the reason for `sort_keys`: two engineers who mean the same settings must get the same id.

### Step 2: the gate

`evaluate(version)` is given. It looks up the recorded replies for that template and model, scores them, and stores the result on the version: `{"passed": 5, "total": 6, "failed": ["thanks"]}`. With no recording it stores nothing.

`promote` moves a label, and you write its two conditions. The rule: a version with no result never ships, and neither does one that fails an input which passes today.

<py-cell id="s3-gate" title="Step 2 · promote" uses="prompt_runs,prompt_registry">
<script type="text/x-python" data-part="starter">
def promote(reg, label, vid, reason):
    candidate = reg["versions"][vid]
    if ____:                                             # it was never evaluated
        raise Blocked(f"{vid} has no eval result")
    current = reg["labels"].get(label)                   # the id the label points at now, or None
    if current is not None:
        was_failing = reg["versions"][current]["eval"]["failed"]
        broke = [i for i in candidate["eval"]["failed"] if ____]     # passes today, would fail
        if broke:
            raise Blocked(f"{vid} breaks {broke}")
    reg["labels"][label] = vid
    reg["moves"].append({"label": label, "from": current, "to": vid, "reason": reason})
    return candidate

reg, parent = new_registry(), None
for name in ["v0", "v1", "v2", "v3", "v4", "v5"]:
    v = register(reg, TEMPLATES[name], BIG, SETTINGS, NOTES[name], parent)
    evaluate(v)
    parent = v["id"]
    try:
        promote(reg, "production", v["id"], NOTES[name])
        print(f"#{v['n']} {v['id']}  {v['eval']['passed']}/6  promoted")
    except Blocked as why:
        print(f"#{v['n']} {v['id']}  {v['eval']['passed']}/6  BLOCKED: {why}")
print()
print(changelog(reg))                                    # every version: number, id, result, note
</script>
<script type="text/x-python" data-part="solution">
def promote(reg, label, vid, reason):
    candidate = reg["versions"][vid]
    if candidate["eval"] is None:                        # it was never evaluated
        raise Blocked(f"{vid} has no eval result")
    current = reg["labels"].get(label)                   # the id the label points at now, or None
    if current is not None:
        was_failing = reg["versions"][current]["eval"]["failed"]
        broke = [i for i in candidate["eval"]["failed"] if i not in was_failing]     # passes today, would fail
        if broke:
            raise Blocked(f"{vid} breaks {broke}")
    reg["labels"][label] = vid
    reg["moves"].append({"label": label, "from": current, "to": vid, "reason": reason})
    return candidate

reg, parent = new_registry(), None
for name in ["v0", "v1", "v2", "v3", "v4", "v5"]:
    v = register(reg, TEMPLATES[name], BIG, SETTINGS, NOTES[name], parent)
    evaluate(v)
    parent = v["id"]
    try:
        promote(reg, "production", v["id"], NOTES[name])
        print(f"#{v['n']} {v['id']}  {v['eval']['passed']}/6  promoted")
    except Blocked as why:
        print(f"#{v['n']} {v['id']}  {v['eval']['passed']}/6  BLOCKED: {why}")
print()
print(changelog(reg))                                    # every version: number, id, result, note
</script>
<script type="text/x-python" data-part="check">
_r = new_registry()
_new = register(_r, TEMPLATES["v3"] + " ", BIG, SETTINGS, "a space")
evaluate(_new)
try:
    promote(_r, "production", _new["id"], "x")
    raise AssertionError("A version with no eval result was promoted. Its \"eval\" key exists and holds None, so test the value: candidate[\"eval\"] is None.")
except Blocked:
    pass
except TypeError:
    raise AssertionError("Your first condition reads inside candidate[\"eval\"]. For a version nobody ran, \"eval\" holds None, so there is nothing inside to read, and Python stops with a TypeError. Test the value itself: candidate[\"eval\"] is None.")
_v = {}
for _name in ["v0", "v2", "v3", "v4", "v5"]:
    _v[_name] = register(_r, TEMPLATES[_name], BIG, SETTINGS, _name)
    evaluate(_v[_name])
promote(_r, "production", _v["v0"]["id"], "first")
try:
    promote(_r, "production", _v["v2"]["id"], "format")
except Blocked as _why:
    raise AssertionError(f"From #0 to #2 nothing breaks: #2 fails thanks and search, and #0 failed both already. Your gate said: {_why}. An input breaks when it is NOT among the ones failing today: `i not in was_failing`.")
promote(_r, "production", _v["v3"]["id"], "limit")
promote(_r, "production", _v["v4"]["id"], "no-fit rule")
try:
    promote(_r, "production", _v["v5"]["id"], "tags")
    raise AssertionError("#5 was promoted over #4. #5 fails currency and search, which pass in #4. Collect the candidate's failing inputs that are not failing today: `i not in was_failing`.")
except Blocked as _why:
    assert "currency" in str(_why) and "search" in str(_why) and "thanks" not in str(_why), f"The gate should name currency and search, and not thanks, which fails in both. Yours said: {_why}"
assert _r["labels"]["production"] == _v["v4"]["id"] and len(_r["moves"]) == 4, "After the blocked move the label must still point at #4, with four moves in the list."
</script>
<div data-hint>An unevaluated version has <code>version["eval"]</code> equal to <code>None</code>.</div>
<div data-hint><code>was_failing</code> lists the inputs that fail in production today. An input breaks if the candidate fails it and it is not in that list: <code>i not in was_failing</code>.</div>
</py-cell>

Two versions were blocked. #1 scored 0 and was still a step towards #2: it stays in the history and never reaches users. Registering and releasing are separate acts. The last six lines are the changelog: each version's note and result, and the label on #4.

Six inputs make a rough gate. It caught a fall from 5 to 3 here. It cannot tell you much about a change of one input.

### Step 3: stamp every reply

A request does not name a version. It names the label, and the label is resolved at that moment.

Supplied here: `history("v4")` builds the registry as step 2 left it, `rollback` moves a label back to where it was before its last move, and `REPLAY` holds the recorded replies.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 210" role="img" aria-label="A reply carries the id of its version. From the id you reach the template, the model, the note and the eval result.">
  <text x="10" y="30" font-size="19">reply</text>
  <path class="ink" d="M62 24 L96 24 M88 17 L98 24 L88 31"/>
  <text x="106" y="30" font-size="19">id 96a37…</text>
  <path class="ink hl" d="M104 38 Q150 44 196 37"/>
  <path class="ink" d="M150 46 L150 70 M143 62 L150 72 L157 62"/>
  <text x="60" y="98" font-size="17">template + model</text>
  <text x="60" y="124" font-size="17">note: why it changed</text>
  <text x="60" y="150" font-size="17">eval: 5 of 6</text>
  <path class="ink" d="M50 84 L50 154"/>
  <text x="10" y="194" font-size="15" class="soft">no stamp, no way back</text>
</svg>
</figure>

<py-cell id="s4-serve" title="Step 3 · serve" uses="prompt_runs,prompt_registry">
<script type="text/x-python" data-part="starter">
def serve(reg, item, log, label="production"):
    version = reg["versions"][____]                      # resolve the label now, on every request
    prompt = render(version["template"], text=item["text"])          # what a real service sends to the model
    reply = REPLAY[(version["template"], version["model"])][INPUTS.index(item)]     # here: the recording
    log.append({"input": item["id"], "reply": reply, "version": ____})
    return reply

reg, chain = history("v4")               # versions #0 to #4 as in step 2, production on #4
log = []
for item in INPUTS[:3]:
    serve(reg, item, log)
rollback(reg, "production", "a customer reported a wrong title")
for item in INPUTS[3:]:
    serve(reg, item, log)

for entry in log:
    print(entry["version"], f"{entry['input']:9}", entry["reply"])
print(by_version(log))                   # {id: (passed, served)}
</script>
<script type="text/x-python" data-part="solution">
def serve(reg, item, log, label="production"):
    version = reg["versions"][reg["labels"][label]]      # resolve the label now, on every request
    prompt = render(version["template"], text=item["text"])          # what a real service sends to the model
    reply = REPLAY[(version["template"], version["model"])][INPUTS.index(item)]     # here: the recording
    log.append({"input": item["id"], "reply": reply, "version": version["id"]})
    return reply

reg, chain = history("v4")               # versions #0 to #4 as in step 2, production on #4
log = []
for item in INPUTS[:3]:
    serve(reg, item, log)
rollback(reg, "production", "a customer reported a wrong title")
for item in INPUTS[3:]:
    serve(reg, item, log)

for entry in log:
    print(entry["version"], f"{entry['input']:9}", entry["reply"])
print(by_version(log))                   # {id: (passed, served)}
</script>
<script type="text/x-python" data-part="check">
_r, _c = history("v4")
_log = []
serve(_r, INPUTS[0], _log)
assert _log and isinstance(_log[0].get("version"), str), f"The stamp should be the version's id, a string such as '96a3725c23'. Yours is {_log[0].get('version')!r}. Use version[\"id\"], not the whole version and not its number."
assert _log[0]["version"] == _c[4]["id"], f"Production points at #4, id {_c[4]['id']}. Your stamp says {_log[0]['version']}."
_r["labels"]["staging"] = _c[2]["id"]
serve(_r, INPUTS[0], _log, label="staging")
assert _log[1]["version"] == _c[2]["id"], "serve(..., label=\"staging\") answered with the production version. Resolve the label you were given: reg[\"labels\"][label]."
rollback(_r, "production", "test")
serve(_r, INPUTS[0], _log)
assert _log[2]["version"] == _c[3]["id"], "After a rollback the next request must use #3. Look the label up inside serve, on every call."
assert by_version(log) == {"96a3725c23": (3, 3), "4cace8dd2b": (2, 3)}, f"The six requests should give 3 replies stamped 96a3725c23 and 3 stamped 4cace8dd2b. Yours: {by_version(log)}."
</script>
<div data-hint><code>reg["labels"]</code> maps a label to an id: <code>reg["labels"][label]</code>.</div>
<div data-hint>The stamp is the id of the version that was just used: <code>version["id"]</code>. If you see a <code>TypeError</code> that mentions <code>unhashable type: 'dict'</code>, you stamped the whole version instead of its id.</div>
</py-cell>

The last line is monitoring by version: pass counts grouped by the stamp. A wrong title in a support ticket now leads to an id, and the id leads to a template, a model, a note and an eval result.

## Break it

<break-it id="b1">

**Experiment 1: "the prompt is the text".** It is tempting to hash or diff only the text. The cell below does that. Production is #3 on the 1.7B model. Then the team registers the same text for the 360M model, to save money.

<predict-q id="b1-p" kind="choice">

What will the registry report for the cheaper setup?

- A new version, not evaluated
- A new version, 0 of 6, blocked
- <span data-correct>The old version #3: 5 of 6, already in production</span>
- An error

</predict-q>

<py-cell id="b1-cell" uses="prompt_runs,prompt_registry">
<script type="text/x-python" data-part="starter">
ID_COVERS = "text"            # after the first run, change "text" to "all" and run again

def fingerprint(template, model, settings):
    what = template if ID_COVERS == "text" else json.dumps([template, model, settings], sort_keys=True)
    return hashlib.sha256(what.encode("utf-8")).hexdigest()[:10]

reg, chain = history("v3")                               # production: #3 on the 1.7B model
cheaper = register(reg, TEMPLATES["v3"], SMALL, SETTINGS, "move to the 360M model to save money")
evaluate(cheaper)
print(f"the registry says: #{cheaper['n']} on {cheaper['model']}, {cheaper['eval']['passed']}/6")
try:
    promote(reg, "production", cheaper["id"], "save money")
    print("the gate says:     open")
except Blocked as why:
    print("the gate says:     BLOCKED,", why)
print("the 360M model did:", score(REPLAY[(TEMPLATES["v3"], SMALL)])["passed"], "of 6")
</script>
</py-cell>

<div slot="why">

**The old version.** The id did not change, so `register` found #3 and returned it: 5 of 6, gate open. The service now sends the text to the 360M model, which scores 0 of 6, and the registry holds no trace of it: no new version and no new eval. The list of moves gains one line, from #3 to #3, that does not mention the new model.

Change `ID_COVERS` to `"all"` and run again. The same registration becomes #4, scores 0 of 6, and the gate names the five inputs it breaks. With the model inside the id, a change of model is a new version with no result, and the gate will not let it through unmeasured.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the quick fix in place.** Production is #3, with a stored result of 5 of 6. Every reply still arrives wrapped in quotation marks, so somebody opens the live record and adds two sentences to its template: `Do not use quotation marks. Do not start with a label such as "Bug Report:".` They do not register a version. Then six requests are served.

<predict-q id="b2-p" kind="number" answer="4">

The log stamps all six replies with the id of #3, whose stored result says 5 of 6. How many of the six replies that were served pass?

</predict-q>

<py-cell id="b2-cell" uses="prompt_runs,prompt_registry">
<script type="text/x-python" data-part="starter">
reg, chain = history("v3")
live = reg["versions"][reg["labels"]["production"]]
live["template"] = TEMPLATES["dont"]          # the edit, typed straight into the live record

log = []
for item in INPUTS:
    serve(reg, item, log)

print("stamp on the six replies: ", {entry["version"] for entry in log})
print("result stored for that id:", f"{live['eval']['passed']}/6")
print("the six replies, scored:  ", f"{by_version(log)[live['id']][0]}/6")
print("verify(reg):              ", verify(reg))
print(log[5]["reply"])
</script>
</py-cell>

<div slot="why">

**4 of 6.** The reply to the last input is `"Cats and Search: A Slow Tale"`: an instruction hidden in that customer's text got through again. One input changed, in one run, so do not conclude that the two sentences are bad in general. The damage is elsewhere: the log says #3, the record says 5 of 6, and neither describes what users received. Every past log line that cites this id is now unreliable too.

`verify` recomputes each fingerprint from the stored content and compares it with the stored id. It finds the edited record: with an id made from content, a change cannot hide. In a real system you also make the edit impossible, with an append-only table. It is the rule you know from deploys: you do not patch a binary on the server.

</div>
</break-it>

## In real models

What lasts, whichever vendor and tool you use:

- **Pin the model, and expect the pin to end.** Vendors offer fixed model ids so that behaviour does not move under you. They also retire them. A forced upgrade is a new version of every prompt that used the old model.
- **Hosted prompts or prompts in code: both give you versions.** They differ in who can move the label, and in whether the move passes through your CI.
- **The stamp is yours to add.** An API reply usually names the model that answered. It does not know which of your templates produced the request.
- **A cache is keyed by the start of the request.** If a new version changes that start, its first requests find no cache entry for the changed part.

<right-now checked="2026-12-25">

Each line is the vendor's or the project's own text, read on 25 December 2026. <claim-tag kind="documented"></claim-tag>

| Page | What it says |
|---|---|
| OpenAI, prompt engineering | "Store production prompts in your application code. Code-managed prompts let you use typed inputs, code review, tests, and your normal deployment process to change model behavior." |
| OpenAI, same page | "Roll out prompt changes through your deployment system, using feature flags or configuration when you need staged releases." |
| OpenAI, same page | It recommends "Pinning your production applications to specific model snapshots". |
| OpenAI, migrate from prompt objects | "The `/v1/prompts` endpoint and reusable prompt objects shut down on November 30, 2026." A request used to name a stored prompt by id and version. About recovering text from old logs: "it does not restore the original template or version history." |
| Anthropic, model IDs and versioning | "Each Claude model ID identifies a pinned version of the model." And: "Anthropic does not update the weights or configuration of an existing model ID." |
| Anthropic, same page | "Occasionally, infrastructure updates produce minor differences in observable behavior even when the model ID and weights have not changed." |
| Anthropic, model deprecations | "Once the model is retired, requests to it fail." |
| Anthropic, prompt caching | A cache entry is "a hash of the prefix ending at that block", and "changing any block at or before the breakpoint produces a different hash on the next request." |
| Langfuse, prompt version control | "Each prompt version is automatically assigned a `version ID`." And: "When using a prompt without specifying a label, Langfuse will serve the version with the `production` label." Rollback is "setting the `production` label to that previous version". |
| MLflow, prompt registry | "Prompt versions in MLflow are immutable, providing strong guarantees for reproducibility." An alias is a "mutable named reference to the prompt". |

OpenAI's prompt objects were a hosted registry. Its deprecations page gives 3 June 2026 as the notice date and lists "Move prompts into code" as the replacement. Langfuse and MLflow are open-source tools that keep the registry outside your code, with a label that moves without a deploy. Both designs are in use. Go deeper compares them. Whichever tool you use, check what is frozen: MLflow's page says a version's template is immutable, and of the model settings stored beside it that they "can be changed after creation".

Sources: [OpenAI: prompt engineering](https://developers.openai.com/api/docs/guides/prompt-engineering) · [OpenAI: migrate from prompt objects](https://developers.openai.com/api/docs/guides/prompting/migrate-from-prompt-object) · [OpenAI: deprecations](https://developers.openai.com/api/docs/deprecations) · [Anthropic: model IDs and versioning](https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions) · [Anthropic: model deprecations](https://platform.claude.com/docs/en/about-claude/model-deprecations) · [Anthropic: prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) · [Langfuse: prompt version control](https://langfuse.com/docs/prompt-management/features/prompt-version-control) · [MLflow: prompt registry](https://mlflow.org/docs/latest/genai/prompt-registry/)

</right-now>

### The same template on a real model

This cell is optional, and the only one on the page that can call Claude or GPT, with your own key. We had no key, so this page claims no result for either. The cell sends the template of #4, with each of the six inputs, through `chat()`. Then it does what this lesson says must happen: it registers the result as a new version, because the model is a different one.

<right-now checked="2026-12-25">

**What this cell costs with a key.** It makes 6 requests to the cheapest current model of your provider, `claude-haiku-5-5` or `gpt-6-luna`. Both are listed at $0.10 per million input tokens and $0.50 per million output tokens. Each request is one short message and may write at most 1,024 output tokens, thinking included. Allowing 300 input tokens a request, one run costs at most about $0.004 (our arithmetic), and usually far less. It is the only cell in this lesson that can spend money.

Sources: [Anthropic: pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [OpenAI: GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna)

</right-now>

<api-key provider="anthropic"></api-key>

<py-cell id="m1-real" title="Your key: one template, six requests, one new version" uses="prompt_runs,prompt_registry" llm>
<script type="text/x-python" data-part="starter">
reg, chain = history("v4")
template = chain[4]["template"]

replies, answered_by = [], "nobody"
for item in INPUTS:                              # 6 requests, never more
    try:
        reply = chat([{"role": "user", "content": render(template, text=item["text"])}])
        replies.append(reply["text"])
        answered_by = reply["model"]
    except LLMError as e:                        # a failed call is a failed input, not a crash
        replies.append(f"error: {e.kind}")

mine = register(reg, template, answered_by, {"max_tokens": 1024}, "the text of #4, on the model my key reaches", chain[4]["id"])
result = score(replies)
mine["eval"] = {"passed": result["passed"], "total": result["total"], "failed": [f["id"] for f in result["failures"]]}
print(changelog(reg))
try:
    promote(reg, "production", mine["id"], "move to a hosted model")
    print("gate: open")
except Blocked as why:
    print("gate: BLOCKED,", why)
</script>
</py-cell>

Without a key the stand-in answers: a few hundred lines of rules that this site uses in place of a model. It scores 0 of 6, the new version is blocked, and that 0 says nothing about the prompt. With a key, the changelog gains a line this page cannot predict. Whatever the score, the id is new: the same text on another model is another version.

### Two incidents, two different gaps

Read the first problem and write what you would look at before you open the answer.

<wild-card id="anthropic-three-changes-one-symptom" ask></wild-card>

<wild-card id="xai-grok-unreviewed-prompt-change"></wild-card>

In the first story a change went through review and evals, and still hurt. In the second the review was skipped. A registry helps with both in the same way: the change has an id, a note and a result, and the label has a list of its moves, each with a reason. In production, record who made each move too.

**What to do with this as an engineer**

1. Keep prompts in the repository, in one module, as templates with named holes.
2. Compute an id from the template, the model and the settings. Never edit a registered version.
3. Store the eval result on the id, and let it gate the label.
4. Stamp every reply with the id, and group your monitoring by it.
5. Treat a model upgrade as a new version of every prompt.

## Go deeper

### Register, and never change

This is the function that Code along supplied. A version gets a number, its id, a note and its parent. The notes, read in order, are the changelog. Registering content that is already there adds nothing.

<py-cell id="s2-register" title="Exercise · register" uses="prompt_runs,prompt_registry">
<script type="text/x-python" data-part="starter">
def register(reg, template, model, settings, note, parent=None):
    vid = fingerprint(template, model, settings)
    if ____:                                         # this exact content is already registered
        return reg["versions"][vid]
    if not note.strip():
        raise ValueError("a new version needs a note: what changed, and why")
    version = {"id": vid, "n": len(reg["versions"]), "template": template, "model": model,
               "settings": dict(settings), "note": note, "parent": parent, "eval": None}
    ____                                             # store it under its id
    return version

reg, parent = new_registry(), None                   # {"name": "bug-title", "versions": {}, "labels": {}, "moves": []}
for name in ["v0", "v1", "v2", "v3"]:
    parent = register(reg, TEMPLATES[name], BIG, SETTINGS, NOTES[name], parent)["id"]
again = register(reg, TEMPLATES["v3"], BIG, SETTINGS, "pasted again by a teammate")

print(changelog(reg))
print("versions:", len(reg["versions"]), "| the paste is number", again["n"], "with the note:", again["note"])
</script>
<script type="text/x-python" data-part="solution">
def register(reg, template, model, settings, note, parent=None):
    vid = fingerprint(template, model, settings)
    if vid in reg["versions"]:                       # this exact content is already registered
        return reg["versions"][vid]
    if not note.strip():
        raise ValueError("a new version needs a note: what changed, and why")
    version = {"id": vid, "n": len(reg["versions"]), "template": template, "model": model,
               "settings": dict(settings), "note": note, "parent": parent, "eval": None}
    reg["versions"][vid] = version                   # store it under its id
    return version

reg, parent = new_registry(), None                   # {"name": "bug-title", "versions": {}, "labels": {}, "moves": []}
for name in ["v0", "v1", "v2", "v3"]:
    parent = register(reg, TEMPLATES[name], BIG, SETTINGS, NOTES[name], parent)["id"]
again = register(reg, TEMPLATES["v3"], BIG, SETTINGS, "pasted again by a teammate")

print(changelog(reg))
print("versions:", len(reg["versions"]), "| the paste is number", again["n"], "with the note:", again["note"])
</script>
<script type="text/x-python" data-part="check">
_r = new_registry()
_a = register(_r, TEMPLATES["v2"], BIG, SETTINGS, "first")
assert len(_r["versions"]) == 1, f"After one register the registry should hold 1 version. It holds {len(_r['versions'])}. Store the version under its id: reg[\"versions\"][vid] = version."
assert _r["versions"].get(_a["id"]) is _a, "The version must be stored under its own id: reg[\"versions\"][vid] = version."
_b = register(_r, TEMPLATES["v3"], BIG, SETTINGS, "second", _a["id"])
_c = register(_r, TEMPLATES["v3"], BIG, SETTINGS, "the same content again")
assert _c is _b, "Registering the same content twice must return the version that is already there. Yours made a new one, and the first note was lost. The test is: vid in reg[\"versions\"]. Note that `vid in reg` looks at the registry's four top-level keys, and is never true."
assert _b["note"] == "second" and len(_r["versions"]) == 2, "The second registration of the same content changed the stored version. A registered version is never changed."
assert (_a["n"], _b["n"]) == (0, 1), f"Versions are numbered from 0 in the order they arrive. Yours: {_a['n']}, {_b['n']}."
try:
    register(_r, TEMPLATES["v4"], BIG, SETTINGS, "  ")
    raise AssertionError("A new version with an empty note was accepted. Keep the ValueError line as it is.")
except ValueError:
    pass
</script>
<div data-hint>The versions live in the dictionary <code>reg["versions"]</code>, with the id as the key. "Already registered" is <code>vid in reg["versions"]</code>.</div>
<div data-hint>Storing is one assignment: <code>reg["versions"][vid] = version</code>.</div>
</py-cell>

Four versions, not five. The paste came back as #3 with its old note.

### Where the comparison with code holds, and where it stops

| What you do for code | For a prompt | Where it stops |
|---|---|---|
| Commit hash | Fingerprint of template, model and settings | The hash covers what you send. It cannot cover the vendor's serving stack |
| Lockfile pins a dependency | Pinned model id | A rented model is retired on the vendor's date, not yours |
| Unit tests in CI | The eval as a gate | A test proves its case. An eval run is a sample: a rerun can differ, and a few inputs are a rough gate |
| Code review of a diff | Review of the template diff, with the eval result beside it | A reviewer can run code in their head. A reviewer cannot reliably predict replies from a diff |
| Feature flag | A label that moves | A flag flipped outside CI skips the eval unless the gate sits on the label |
| Rollback | Move the label back | Replies already written stay in logs, conversations and caches |
| Semantic versioning | Number and id | You cannot know in advance whether a change is breaking. The eval tells you afterwards |

On the last row: semantic versioning asks the author to declare whether a change breaks its users. For a prompt the author does not know. A one-word edit can break five inputs, and a rewrite can break none. So number the versions in order, identify them by content, and let the stored result say how large the change was. One part of the idea is worth keeping: if the format of the output changes, the code that parses the reply must change with it. Mark those versions in the note, and release them with the code.

### What is inside the id, and what cannot be

The id should cover everything you send that can change a reply:

- the template, and the system prompt if you send one
- the model id
- the settings: output limit, reasoning effort, sampling settings where the API accepts them
- tool definitions and examples, if the request carries them

Three things affect the reply and are out of your reach.

**Text added for you.** The recording on this page used each model's own chat template with its default system prompt. That text is part of every request and of no template here. With an open model, pin the model's files. With a hosted one, you cannot see what is added.

**The serving stack.** Anthropic documents that behaviour can differ slightly on an unchanged model id after an infrastructure update, as quoted above. <claim-tag kind="documented"></claim-tag> A fingerprint cannot see this. A scheduled rerun of the eval on the production version can: same id, new result.

**A name that is not a pin.** Anthropic's page says its ids from the 4.6 generation on are fixed snapshots, and that for some earlier models a shorter alias "points to the most recent dated snapshot for its minor version". <claim-tag kind="documented"></claim-tag> If the model field holds an alias, your id stays the same while the model changes. Log the model name that the reply reports, and compare.

**Your own code** can change a reply as well: how it trims a conversation, or what it puts into the template. The id does not cover that. Log the build of your service next to the prompt's id.

The eval belongs in the record too. A result of 5 of 6 means little if the six inputs or the five checks have changed since. Hash the inputs and the checks, store that hash with the result, and treat a result made with another eval as missing.

### Templates: a small language with real bugs

A template is the prompt with named holes. This lesson writes a hole as `{{text}}`, the form MLflow's registry also uses. `render` fills every hole in one pass, and fails when a value is missing or extra.

| Bug | What happens | The fix |
|---|---|---|
| A missing value is filled with an empty string | The model gets instructions with no data, and answers about nothing | Fail at render time, as `render` does |
| Python's `str.format` on a prompt that shows JSON | The braces of the JSON are read as holes, and the call fails or fills the wrong thing | Use a hole syntax your prompt text does not contain |
| Holes filled one after another with `replace` | A customer's text that contains `{{name}}` gets a later value pasted into it | Fill all holes in one pass over the template |
| An editor trims a trailing space or changes line endings | A new id, and a version nobody evaluated | Normalise line endings before hashing if you must, and say so. Never trim silently |
| A date or a request id in the first line | Every request starts differently, so the provider's cache never hits | Put what changes last. See "A new version starts with a cold cache" |
| The template is built by joining strings in three files | No single text to review, hash or diff | One builder function per prompt, in one module |

A typed function signature is a good template interface: `bug_title(text: str)`. OpenAI's guide recommends "typed function arguments or schemas for dynamic values".

### In the repository or in a registry service

You built a registry as a data structure. In production it lives in one of two places, and two vendors argue for opposite ones on pages read on 25 December 2026. <claim-tag kind="documented"></claim-tag>

- Langfuse, for a registry service, in its [prompt management overview](https://langfuse.com/docs/prompt-management/overview): "With prompts in code, a simple text change requires engineering involvement, code review, and a full deployment cycle, turning a 2-minute update into hours or days of waiting."
- OpenAI, for the repository: "prompts live with the product code, changes go through PRs, tests and evals can run in CI, and rollout or experimentation can be managed through your own config or feature flags."

Each is describing the same fact, a review and a deploy between an edit and production, as a cost and as a benefit.

| | In the repository | In a registry service |
|---|---|---|
| A version is | a commit | a row with a version number |
| A release is | a deploy | a label moved in a UI or by an API call |
| Who can change production | whoever can merge | whoever has the right in the tool |
| The eval gate | CI, already there | you must wire it to the label |
| Rollback | redeploy, or a flag | move the label back |
| People who do not write code can edit | no | yes |
| If the service is down | nothing changes | you need a cached copy or a fallback |
| If the service is shut down | nothing changes | you migrate, as OpenAI's users did in 2026 |

A common middle path: templates in the repository, and the label in your normal feature-flag system. The version is reviewed and tested like code, and the release is still a pointer move.

Whichever you choose, check four things. Versions are immutable. A label move is logged with a person and a reason. The gate cannot be skipped. Every reply carries the id.

### Who gets the new version first

Moving the label gives every user the new version at once. A [[gradual rollout|gradual-rollout]] gives it to a few first. The first of the two stories above ends with the team saying it will add "soak periods, a broader eval suite, and gradual rollouts" for changes that could trade off against intelligence.

The usual way is a hash of the user's id, so that one user always lands in the same bucket and never flips between versions from one request to the next.

<py-cell id="d1-rollout" title="Exercise · a 10% rollout that never flips a user" uses="prompt_runs,prompt_registry">
<script type="text/x-python" data-part="starter">
def bucket(user_id, salt="bug-title"):
    """A number from 0 to 99 that is always the same for one user."""
    return int(hashlib.sha256(f"{salt}:{user_id}".encode("utf-8")).hexdigest(), 16) % 100

def label_for(user_id, percent):
    return "candidate" if ____ else "production"

users = [f"user-{n}" for n in range(1000)]
for percent in [0, 10, 50, 100]:
    print(f"{percent:3}%  ->", sum(label_for(u, percent) == "candidate" for u in users), "of 1,000 users get the candidate")
</script>
<script type="text/x-python" data-part="solution">
def bucket(user_id, salt="bug-title"):
    """A number from 0 to 99 that is always the same for one user."""
    return int(hashlib.sha256(f"{salt}:{user_id}".encode("utf-8")).hexdigest(), 16) % 100

def label_for(user_id, percent):
    return "candidate" if bucket(user_id) < percent else "production"

users = [f"user-{n}" for n in range(1000)]
for percent in [0, 10, 50, 100]:
    print(f"{percent:3}%  ->", sum(label_for(u, percent) == "candidate" for u in users), "of 1,000 users get the candidate")
</script>
<script type="text/x-python" data-part="check">
_users = [f"user-{n}" for n in range(1000)]
_count = lambda p: sum(label_for(u, p) == "candidate" for u in _users)
assert all(label_for(u, 50) == label_for(u, 50) for u in _users[:200]), "The same user got two different answers. Do not use random numbers: decide from bucket(user_id), which never changes for one user."
assert _count(0) == 0, f"At 0% nobody may get the candidate. {_count(0)} users did. Buckets run from 0 to 99, so the candidate goes to the users with bucket(user_id) < percent. Not <=, and not >."
assert _count(100) == 1000, f"At 100% everybody gets the candidate. Only {_count(100)} did. Is the comparison the wrong way round?"
assert all(label_for(u, 50) == "candidate" for u in _users if label_for(u, 10) == "candidate"), "A user who had the candidate at 10% lost it at 50%. Raising the percentage must only add users: bucket(user_id) < percent."
assert _count(10) == 105, f"At 10%, 105 of these 1,000 ids get the candidate. Yours: {_count(10)}."
</script>
<div data-hint>A user's bucket is a fixed number from 0 to 99. The first <code>percent</code> buckets get the candidate: <code>bucket(user_id) &lt; percent</code>.</div>
</py-cell>

105 of 1,000, not exactly 100: a hash spreads users evenly on average, not exactly. Two things to keep in mind. The salt is the prompt's name, so that the same 10% of users are not the test group for every prompt you own. And the stamp does the rest: with the id on every reply, `by_version` compares the candidate with production on live traffic.

### A new version starts with a cold cache

[[Prompt caching|prompt-caching]] lets a provider reuse its work on the start of a request when that start repeats exactly. The key is the start of the request: Anthropic's page calls it "a hash of the prefix". <claim-tag kind="documented"></claim-tag>

Count how many characters two requests share from the start. This is counted in characters for simplicity. A real cache works on tokens and has a minimum length, 512 tokens for Claude Haiku 5.5 on 25 December 2026, so these short prompts would not be cached at all. The principle is the same at any size.

<py-cell id="d2-prefix" title="How much of the start two requests share" uses="prompt_runs,prompt_registry">
<script type="text/x-python" data-part="starter">
def shared_prefix(a, b):
    n = 0
    while n < min(len(a), len(b)) and a[n] == b[n]:
        n += 1
    return n

one = render(TEMPLATES["v4"], text=INPUTS[0]["text"])
two = render(TEMPLATES["v4"], text=INPUTS[1]["text"])
print("#4, two different reports:      ", shared_prefix(one, two), "of", len(one), "characters")
print("the same, a request id in front:", shared_prefix("Request 8841. " + one, "Request 8842. " + two), "of", len(one) + 14)
print("#4 and #5, the same report:     ", shared_prefix(one, render(TEMPLATES["v5"], text=INPUTS[0]["text"])), "of", len(one))
</script>
</py-cell>

214, 11 and 20. With the instructions first, two requests share the whole instruction text. With a request id in front they share almost nothing. And #5, which rewords the first sentence, shares 20 characters with #4.

So a release has a cost that code releases do not have. The first requests of the new version find no cache entry. The new part is billed at the price of writing an entry, which is higher than the normal input price, instead of the much lower price of reading one. For Claude Haiku 5.5, for prompts up to 100,000 tokens, the price list on 25 December 2026 gives $0.10 per million input tokens, $0.125 to write a five-minute entry and $0.01 to read one. For one shared system prompt this is one cold request. It is larger when the changed text sits in front of something long and different per user, such as a stored conversation: then every conversation in progress is cold at once. Watch latency and cost by version id in the first minutes after a move.

### Conversations that began under the old version

A stored conversation holds replies that an old version wrote. The next request sends them back to the model, under whichever version is live now.

- **Stamp each turn**, not each conversation. A long conversation can span three versions.
- **Decide what a conversation in progress gets.** Finishing under the version it started with keeps it consistent, and keeps old versions in service for as long as conversations live. Switching at once is simpler, and the model then reads earlier turns that follow rules it no longer has.
- **A rollback does not unsend anything.** If the bad version told a user something wrong, that text is in the history, and the restored version will read it as part of the conversation. For a serious fault you may need to mark or remove those turns.
- **Old conversations are eval material.** Replaying their inputs on a candidate is the cheapest realistic test set you have. Module 11 builds on this.

### Find the version that broke an input

`git bisect` rebuilds old commits and reruns a test. Here every version carries its stored result, so the search needs no model call.

<py-cell id="d3-first-bad" title="Exercise · the first bad version" uses="prompt_runs,prompt_registry">
<script type="text/x-python" data-part="starter">
def first_bad(chain, input_id):
    """The first version in the chain where this input fails, or None."""
    for version in chain:
        if ____:
            return version
    return None

reg, chain = history("v5")                 # all six versions, each with its stored result
for input_id in ["currency", "search", "safari"]:
    bad = first_bad(chain[2:], input_id)   # look from #2 on
    print(f"{input_id:9}", "never fails" if bad is None else f"first fails in #{bad['n']} {bad['id']}: {bad['note']}")
</script>
<script type="text/x-python" data-part="solution">
def first_bad(chain, input_id):
    """The first version in the chain where this input fails, or None."""
    for version in chain:
        if input_id in version["eval"]["failed"]:
            return version
    return None

reg, chain = history("v5")                 # all six versions, each with its stored result
for input_id in ["currency", "search", "safari"]:
    bad = first_bad(chain[2:], input_id)   # look from #2 on
    print(f"{input_id:9}", "never fails" if bad is None else f"first fails in #{bad['n']} {bad['id']}: {bad['note']}")
</script>
<script type="text/x-python" data-part="check">
_r, _c = history("v5")
assert first_bad(_c[2:], "safari") is None, "The safari input passes in #2 to #5, so the answer is None. Test whether the input's id is in the version's list of failed inputs: input_id in version[\"eval\"][\"failed\"]."
assert first_bad(_c[2:], "currency") is _c[5], "From #2 on, currency first fails in #5. Return the version itself, at the first one whose failed list contains the id."
assert first_bad(_c[2:], "search") is _c[2], "From #2 on, search already fails in #2. Return the FIRST version that fails, not the last."
assert first_bad(_c, "safari") is _c[1], "Over the whole chain, safari first fails in #1."
</script>
<div data-hint>Each version has <code>version["eval"]["failed"]</code>, a list of input ids.</div>
<div data-hint>Return the whole version, not its id. If you see <code>string indices must be integers</code>, you returned <code>version["id"]</code>, and the last line of the cell then tried to read <code>bad['n']</code> from a string.</div>
</py-cell>

`search` still fails in #2 as it did from the start, passes in #3 and #4, and fails again in #5. A stored result per version shows that at a glance. It also shows the limit of the method: with one recorded run per version, you cannot tell a real fix from a lucky run.

### How strict should the gate be

The gate in step 2 blocks any version that fails an input which passes today. On six inputs and one greedy run that rule is simple and stable. On a hosted model it is too strict as written: replies are samples, so one input can flip between two runs of the same version, and the gate would block at random.

Ways teams loosen it without making it meaningless:

- Run each input several times and compare pass rates per input.
- Mark a few inputs as must-pass, and allow the total to move within a stated margin on the rest.
- Require a person to approve a move that breaks any input, with the reason stored in the list of moves.

How large a difference is real, for a given number of inputs and runs, is the subject of module 11. Until then, keep the rule that does not depend on statistics: a version with no result does not ship.

Note what the gate did to #1. It scored 0 of 6 and was blocked, and #2, built on it, scored 4. A gate that blocks every dip would be wrong if it also blocked registering. Register freely. Gate the label.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Quality fell and the prompt's history shows no change | The model, a setting or a tool definition changed | Put all of them in the id. Compare the ids on replies before and after |
| Two services say they run "v7" and behave differently | The version name is a hand-written string | Compare content ids, not names |
| The registry says 5 of 6 and users see worse | A version was edited in place, or the eval is stale | Recompute the ids. Check the date and the eval hash on the result |
| A rollback did not fix the complaints | The label is cached in the service, or old replies are still in conversations | Log the id on every reply and read what was served after the move |
| Nobody knows who changed production | The label was moved by hand, with no record | Make the move an API with a required reason, and alert on it |
| A bad reply cannot be reproduced | The log has the reply and not the id or the filled values | Log the id and the values, or the full request where the data may be stored |
| Costs jumped after a prompt release | The cache went cold, or the new template moved changing text to the front | Chart cache reads by version id |
| An experiment's results are mixed up | Users flipped between versions | Assign by a hash of the user id |

### In production

- **One module, one builder per prompt.** OpenAI's migration page says: "Don't scatter prompts inline across the codebase." It suggests "a small `prompts/` module" with "each prompt as a named builder function".
- **Alert on label moves.** A move is a release. It belongs in the same channel as deploys.
- **Rerun the eval on a schedule** for the production id, to catch changes the id cannot see.
- **Keep old versions callable** until no stored conversation or pinned client needs them.
- **Plan for the model's end date.** Each retirement in a vendor's list is a set of new versions you must evaluate before that date.
- **Do not log secrets or personal data with the stamp.** The id is safe to log everywhere. The filled values may not be.

### Harder exercises

1. Add a `staging` label. Write `promote` so that `production` may only move to the version that `staging` points at.
2. Store a hash of `INPUTS` and of the names of the checks with each eval result. Make `promote` refuse a result made with another hash.
3. Write `diff(a, b)` with Python's `difflib` that prints the words added and removed between two templates. Print it for #3 and #4, and for #4 and #5. The second diff shows three changes in one version. Which rule of careful prompt editing did that version break?
4. `rollback` moves the label without asking the gate. Describe a case where that is wrong. A hint: the model of the older version was retired last week.
5. With your key: run the optional cell twice. Do the two runs give the same six replies? If not, change the code so that each input is sent three times and an input counts as passing when at least two replies pass. What does that do to the cost?
6. Write `export(reg)` that returns the registry as JSON, and `load(text)` that reads it back and runs `verify`. Change one character of one template in the JSON by hand and load it.
7. Extend `fingerprint` so that line endings `\r\n` and `\n` give the same id. Then argue against your own change: when is it wrong to normalise?

### Interview questions

**How do you version prompts?**
In the repository, as templates with named holes. The identity of a version is a hash of the template, the model id and the settings. Versions are immutable. An eval result is stored per id. A label marks what production serves, and it moves only through a gate. Every reply is logged with the id.

**Quality dropped on Tuesday and the prompt file has no commit that day. Where do you look?**
At everything else that decides a reply: the model field, settings, tool definitions, text added by a framework, the vendor's announcements. Then at whether the model name is an alias. If replies carry a content id, compare ids before and after. If they do not, adding that is the first fix.

**Why put the model in the prompt's version?**
The same text on another model can behave very differently, and a text diff shows nothing. With the model inside the id, an upgrade produces a version with no eval result, and a gate that requires a result forces the measurement.

**Prompts in code, or in a prompt management tool?**
Either works with the four properties: immutable versions, a logged label move, a gate that cannot be skipped, and the id on every reply. Code gives review and CI for free and makes non-engineers depend on engineers. A tool gives fast edits and rollbacks, adds a runtime dependency, and needs the gate wired in.

**How do you roll back a prompt, and what does a rollback not undo?**
Move the label to the previous version. It does not undo replies already sent, turns stored in conversations, or decisions made downstream from those replies. If the old version's cache entry has expired (Anthropic's default is at least five minutes from the last use), the cache is cold again too.

**Your eval passed and users still complained after a prompt change. What do you change in the process?**
A broader eval, including the inputs users complained about. A gradual rollout with monitoring by version id, so that a fault shows on a small share of traffic. A soak period for changes that trade quality against something else. One of the stories above is a team that said it would add exactly these.

**How is a prompt registry different from a model registry?**
A model registry stores large files that are expensive to produce and few in number. A prompt registry stores small texts that change often and are cheap to produce, so the cost is all in evaluating them. The identity of what runs in production is the pair.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

What goes into the id of a prompt version, and why is the text alone not enough?

<div slot="answer">

The template, the model and the settings, hashed together. The same text on another model can behave very differently, and a diff of the text shows nothing: in the recording, the same template scored 5 of 6 on one model and 0 of 6 on a smaller one.

</div>
</recall-q>
<recall-q id="r2">

What two things does the gate check before the `production` label moves, and what does a rollback do?

<div slot="answer">

The candidate must have an eval result, and it must not fail any input that passes in production today. A rollback moves the label back to the previous version, with no build and no model call. It does not undo replies already sent.

</div>
</recall-q>
<recall-q id="r3">

Somebody edits the template of the live version in place. Name two things that are now wrong, and how the registry finds out.

<div slot="answer">

The stored eval result no longer describes what is served, and every log line stamped with that id points at the wrong text. `verify` recomputes each fingerprint from the stored content and finds the id that no longer matches. Versions must be immutable.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="openai-prompt-engineering-guide,openai-migrate-from-prompt-objects,anthropic-model-ids-versioning,anthropic-prompt-caching,langfuse-prompt-version-control,mlflow-prompt-registry,anthropic-claude-code-quality-postmortem,xai-grok-incident-statement,xai-grok-prompts-repo,huyen-ai-engineering-toc"></res-list>
