---
id: dev/fixture
title: Fixture: every block on one page
build: Nothing. This page exists to test the site shell and is not a lesson.
minutes: 5
moving: true
checked: 2026-01-01
review_after: 2026-01-31
needs: ["bytes-and-unicode"]
widget: dev-fixture
sources:
  - The Unicode Standard | https://www.unicode.org/standard/standard.html | 2026
---

**This is a test fixture, not a lesson.**

## Predict

<predict-q id="fx-p1" answer="3" accept="3|three" kind="number">

How many bytes does `न` take in UTF-8?

<div slot="reveal">

It is **3**: `224 164 168`.

</div>
</predict-q>

## Play

Type in the box; any interaction here marks Play as done.

<div><label for="fx-text">Try me</label> <input id="fx-text" type="text" value="né" autocomplete="off"></div>

<flow-player flow="fixture-bytes" input-from="#fx-text" title="Counting bytes, one character at a time"></flow-player>

## The idea

A [[token]] is a piece of text. Two [[tokens|token]] sit in a [[context window]] of an [[LLM]]. The matrix [[1, 2], [3, 4]] and the code `[[token]]` must stay as they are. Prices such as $3 in and $15 out are not maths, but $a_1 \cdot b_1 + a_2 \cdot b_2$ is.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 320 180" role="img" aria-label="Text becomes bytes, bytes become ids">
  <text x="10" y="40">text → bytes → ids</text>

  <path class="ink hl" d="M165 50 C190 58 215 58 235 48"/>
  <text x="70" y="90">only this part learns</text>
  <path class="ink no" d="M70 120 L230 150"/>
  <text x="80" y="140">1 char = 1 byte</text>
  <text class="soft" x="10" y="172">soft text: a quiet label</text>
</svg>
</figure>

$$\text{softmax}(x)_i = \frac{e^{x_i}}{\sum_j e^{x_j}}$$

<predict-q id="fx-idea" kind="choice">

A question inside The idea. It must **not** tick Predict. Which of these is one byte?

<ul><li><code>é</code></li><li data-correct><code>a</code></li><li><code>न</code></li></ul>

<div slot="reveal">Only the first 128 characters take one byte.</div>
</predict-q>

### The merge loop

Plain text beside a hand note keeps to one column, so the note sits in the margin on a wide screen and inline on a phone.

| Character | Bytes |
|---|---|
| `a` | 1 |
| `न` | 3 |

> A quote, to check its style.

<catch-up id="bytes-and-unicode">

In this lesson: `न` is one character but **three** bytes.

</catch-up>

## Code along

```python
# a fenced block with a tag inside: <py-cell> and [[token]]
print("$5 and $6")
```

<py-cell id="fx-cell" title="Step 1: count bytes">
<script type="text/x-python" data-part="setup">
import math
</script>
<script type="text/x-python" data-part="starter">
def count_bytes(text):

    # blank lines, [[token]], `ticks`, $x$ and <b>tags</b> must survive

    return ____  # your line

print("ready")
</script>
<script type="text/x-python" data-part="solution">
def count_bytes(text):

    return len(text.encode("utf-8"))
</script>
<script type="text/x-python" data-part="check">
got = count_bytes("é")

assert got == 2, f"Expected 2 bytes for é. You returned {got}."
</script>
<div data-hint>Turn the text into bytes with `encode` first.</div>
<div data-hint>Then take the `len`.</div>
</py-cell>

<py-cell id="fx-needs" title="Step 2: total bytes" needs="fx-cell">
<script type="text/x-python" data-part="starter">
def total_bytes(words):
    return 0  # your line
</script>
<script type="text/x-python" data-part="solution">
def total_bytes(words):
    return sum(count_bytes(w) for w in words)
</script>
<script type="text/x-python" data-part="check">
got = total_bytes(["a", "é"])
assert got == 3, f"Expected 3 bytes for a and é. You returned {got}."
</script>
</py-cell>

<py-cell id="fx-loop" title="Stop: a loop that never ends">
<script type="text/x-python" data-part="starter">
n = 0
while True:
    n += 1
</script>
</py-cell>

<py-cell id="fx-numpy" title="NumPy" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np
print(np.arange(6).reshape(2, 3) @ np.array([1, 0, 2]))
</script>
</py-cell>

<py-cell id="fx-trace" title="Step through" trace>
<script type="text/x-python" data-part="starter">
total = 0
for size in [1, 2, 3]:
    total += size
print("total", total)
</script>
</py-cell>

<py-cell id="fx-readonly" title="Read-only, and it raises on purpose" readonly expect-error>
<script type="text/x-python" data-part="starter">
print({"a": 1}["b"])
</script>
</py-cell>

## Break it

<break-it id="fx-b1">

**Experiment.** Use `len(text)` instead. What does it return for `é`?

<predict-q id="fx-b1-p" answer="1" kind="number">

Your guess?

<div slot="reveal">It is 1.</div>
</predict-q>

<py-cell id="fx-b1-cell">
<script type="text/x-python" data-part="starter">
print(len("é"))
</script>
</py-cell>

<div slot="why">

Python counts characters, not bytes.

</div>
</break-it>

## In real models

<claim-tag kind="documented"></claim-tag> A documented claim. <claim-tag kind="inferred"></claim-tag> An inferred one. <claim-tag kind="not-public"></claim-tag> One nobody outside knows.

<right-now checked="2026-12-25">

A dated snapshot goes here.

</right-now>

<wild-card id="fixture-missing"></wild-card>

## Go deeper

### Interview practice

<design-canvas id="fx-design">

Design a service that counts tokens for every request.

</design-canvas>

<scoring-guide>

- Did you state the request rate?
- Did you say what happens when it fails?

</scoring-guide>

<api-key provider="anthropic"></api-key>

<colab-link notebook="dev/fixture"></colab-link>

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="fx-r1" answer="1 to 4">How many bytes can one character take in UTF-8?<div slot="answer">1 to 4, for example `a` is 1.</div></recall-q>
<recall-q id="fx-r2" answer="3">How many bytes is `न`?<div slot="answer">3.</div></recall-q>
<recall-q id="fx-r3" answer="0 to 255">What values can a byte hold?<div slot="answer">0 to 255.</div></recall-q>
</recall-set>

## Resources

<res-list ids=""></res-list>

Nothing here: this is a fixture.
