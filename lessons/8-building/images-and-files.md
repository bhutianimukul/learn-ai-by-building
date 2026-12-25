---
id: 8-building/images-and-files
title: Images, PDFs and files as input
build: A token counter for images from the vendor's documented rule, the resize the API does to your picture, a PDF read two ways, and a validator that catches a table that looks right and is wrong.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["token-pricing", "api-request"]
widget: images-and-files
sources:
  - Anthropic, Vision | https://platform.claude.com/docs/en/build-with-claude/vision | opened 2026-12-26
  - Anthropic, Coordinates and bounding boxes | https://platform.claude.com/docs/en/build-with-claude/vision-coordinates | opened 2026-12-26
  - Anthropic, PDF support | https://platform.claude.com/docs/en/build-with-claude/pdf-support | opened 2026-12-26
  - Anthropic, Files API | https://platform.claude.com/docs/en/build-with-claude/files | opened 2026-12-26
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
  - OpenAI, Images and vision | https://developers.openai.com/api/docs/guides/images-vision | opened 2026-12-26
  - OpenAI, File inputs | https://developers.openai.com/api/docs/guides/file-inputs | opened 2026-12-26
  - Google, Gemini API, Document understanding | https://aistudio.google.com/docs/document-processing | opened 2026-12-26
  - Google, Gemini API, Media resolution | https://aistudio.google.com/docs/media-resolution | opened 2026-12-26
  - Google, Gemini API, Files API | https://aistudio.google.com/docs/files | opened 2026-12-26
  - Alan, Lessons from Running an LLM Document Processing Pipeline in Production | https://medium.com/alan/lessons-from-running-an-llm-document-processing-pipeline-in-production-33d87f99cdb1 | 2026-03-23
---

A model reads [[tokens|token]]. A photo, a scan or a PDF has to become tokens before a model can use it, and each vendor documents the rule. That rule decides what the input costs, and how many pixels each printed character still has. You compute both, then build the check that every extracted table needs, because a model's reading can look right and be wrong.

### What runs on this page

The token rules are the vendors' own, read on 26 December 2026. The invoice, the PDF and the wrong tables were made by us. **No model looks at an image anywhere on this page:** we had no API key. One optional cell in Go deeper sends a picture to Claude with your own key, and we never ran it with one.

## Predict

You photograph an invoice with a phone: 4032 × 3024 pixels, 12 megapixels. A colleague shrinks the same photo to 1270 × 952 first, about a tenth of the pixels. Both are sent to the same model, one whose documented limit for an image is 1,568 tokens.

<predict-q id="p-photo" kind="choice">

How do the two bills for the image compare?

- The phone photo costs about ten times more: ten times the pixels
- The phone photo costs about three times more
- <span data-correct>The same: 1,564 tokens each</span>
- The small one costs more, because it had to be resized

<div slot="reveal">

**The same, 1,564 tokens each.** An image over the model's limit is shrunk by the API before the model sees it. The 12-megapixel photo becomes 1270 × 952, the largest size of that shape under the limit. Nine pixels in ten are thrown away on the server.

</div>
</predict-q>

## Play

The box computes what Anthropic's API does to an image of the size you choose. Nothing is uploaded.

1. It opens on the phone photo. Read **the model gets** and **tokens**.
2. Press **Screenshot**, then switch the tier to **High resolution**. The same picture now costs more tokens, and nothing is thrown away.
3. Press **A4 scan, 300 DPI** (dots per inch) on the standard tier. How many pixels high is a line of 8-point text when the model gets the page?

<img-lab id="lab"></img-lab>

The player goes through the same computation slowly, for your size, and asks you questions.

<flow-player flow="image-to-tokens" input-from="#lab" title="From pixels to tokens"></flow-player>

## The idea

A model that takes pictures as well as text is called [[multimodal|multimodal-model]]. The image is cut into a grid of small squares, called [[patches|image-patch]], and each patch becomes one [[visual token|visual-token]]. Visual tokens are billed as input tokens, like words.

<catch-up id="token-pricing">

In this lesson: an image of 1,296 visual tokens on a model that costs $4 per million input tokens is 1,296 × 4 ÷ 1,000,000 = $0.005184. A thousand such images are $5.18.

</catch-up>

Anthropic's rule: a patch is 28 × 28 pixels, and a patch that is only partly covered still counts.

$$\text{tokens} = \lceil \text{width} / 28 \rceil \times \lceil \text{height} / 28 \rceil$$

The brackets mean "round up". A 1000 × 1000 image is 1000 ÷ 28 = 35.7, so 36 patches each way: 36 × 36 = 1,296 tokens.

<figure class="hand-note">
<svg viewBox="0 0 460 200" role="img" aria-label="An image of 1000 by 1000 pixels cut into a grid of 28 pixel patches: 36 across and 36 down, 1,296 tokens. One patch is one token.">
  <path class="ink" d="M20 20 L180 20 L180 180 L20 180 Z"/>
  <path class="ink" d="M52 20 L52 180 M84 20 L84 180 M116 20 L116 180 M148 20 L148 180 M20 52 L180 52 M20 84 L180 84 M20 116 L180 116 M20 148 L180 148"/>
  <path class="ink hl" d="M84 84 L116 84 L116 116 L84 116 Z"/>
  <text x="200" y="50" font-size="20">1000 × 1000 pixels</text>
  <text x="200" y="84" font-size="18">28 px patches: 36 across, 36 down</text>
  <text x="200" y="120" font-size="22">36 × 36 = 1,296 tokens</text>
  <path class="ink hl" d="M198 128 Q300 135 410 127"/>
  <text x="200" y="160" font-size="16" class="soft">one patch = one token</text>
  <text x="200" y="182" font-size="16" class="soft">a partly covered patch counts</text>
</svg>
</figure>

Every model also has a ceiling. On Anthropic's standard tier an image may be at most 1,568 pixels on its long side **and** at most 1,568 tokens. An image over either limit is not refused. It is shrunk, keeping its shape, to the largest size that fits. So two photos of the same shape that are both over the limit reach the model at the same size.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="A common mistake, crossed out: a bigger photo means the model sees more. The right version: over the limit the API shrinks it, so the tokens are the same and the pixels are the same.">
  <text x="10" y="32" font-size="20">bigger photo =</text>
  <text x="10" y="58" font-size="20">the model sees more</text>
  <path class="ink no" d="M6 40 L212 34"/>
  <path class="ink" d="M40 72 L40 98 M33 90 L40 100 L47 90"/>
  <text x="10" y="130" font-size="20">over the limit,</text>
  <text x="10" y="156" font-size="20">the API shrinks it</text>
  <path class="ink hl" d="M8 164 Q100 171 196 163"/>
  <text x="10" y="196" font-size="16" class="soft">4032 × 3024 → 1270 × 952</text>
  <text x="10" y="218" font-size="16" class="soft">same tokens. same pixels.</text>
  <text x="10" y="240" font-size="16" class="soft">a slower upload.</text>
</svg>
</figure>

That shrink is where reading goes wrong. A full A4 page ends up 924 pixels wide on the standard tier. A line of 8-point text is then about 12 pixels high, and 5-point small print is under 8. That arithmetic is ours, and we found no smallest readable size on the vendors' pages. Anthropic's page says that resizing "might, for example, make text less legible". <claim-tag kind="documented"></claim-tag>

### A PDF is two inputs

A PDF page can hold text as text: characters with positions, called the [[text layer|text-layer]]. Or it can hold only a picture of text, as a scan does. Run this. In `TINY_PDF`, page 1 has a text layer and page 2 is a scan of the same invoice.

<py-cell id="i-pdf" title="One PDF, read two ways" uses="doc_inputs">
<script type="text/x-python" data-part="starter">
layers = text_layer(TINY_PDF)                 # for each page: (x, y, string), in file order

for number, cells in enumerate(layers, start=1):
    picture = page_picture(TINY_PDF, number)
    size = f"{len(picture[0])} x {len(picture)} pixels" if picture else "none"
    print(f"page {number}: {len(cells)} strings, picture: {size}")

print()
print("page 1, in the order the file holds it:")
order = [s for x, y, s in layers[0]]
print("  " + ", ".join(order[:6]) + ",")
print("  " + ", ".join(order[6:12]) + ", ...")

print()
print("page 2 is only pixels. The end of its last line:")
scan = page_picture(TINY_PDF, 2)
show(shrink([row[-72:] for row in scan[-16:]], 2))
</script>
</py-cell>

Page 1 gives 27 strings, each exactly right. But look at their order: `ITEM, CABLE, HUB, MOUNT, CASE` and only later `QTY, 8, 3`. The page was drawn column by column, which a PDF allows. The rows of the table are only in the positions.

Page 2 gives no strings at all. Every row and column is in place, as ink, and each character has to be recognised from its pixels. That is called [[OCR|ocr]], optical character recognition.

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="One PDF page reaches the model as two things. The text layer has exact characters but loses the layout. The picture keeps the layout but its characters are a best guess.">
  <text x="14" y="34" font-size="20">one PDF page</text>
  <path class="ink" d="M150 28 L200 28 M192 22 L202 28 L192 34"/>
  <path class="ink" d="M150 28 Q170 80 200 96 M190 94 L202 98 L194 88"/>
  <text x="212" y="34" font-size="20">text layer</text>
  <text x="212" y="56" font-size="15" class="soft">exact characters. layout lost.</text>
  <text x="212" y="104" font-size="20">picture</text>
  <text x="212" y="126" font-size="15" class="soft">layout kept. characters guessed.</text>
  <path class="ink hl" d="M12 150 Q200 158 420 149"/>
  <text x="14" y="145" font-size="16">each one has what the other lacks</text>
</svg>
</figure>

So what does a vendor do with a PDF page? Anthropic and OpenAI both document that they send the model **both**: the extracted text and a picture of every page. <claim-tag kind="documented"></claim-tag> You pay for both.

<catch-up id="api-request">

In this lesson: the request is the same `POST`. The `content` of the user message becomes a list of blocks: one block for the image or document, one for your question. Anthropic's page says to put the image first.

</catch-up>

Anthropic and OpenAI take a file in three forms:

| Form | What travels in the request | Watch out for |
|---|---|---|
| [[base64]] | the file's bytes, written as text inside the JSON | a third bigger than the file, and sent again on every turn of a conversation |
| URL | a link the vendor fetches | the vendor must be able to reach it |
| uploaded file | a [[file id|file-id]] from an earlier upload | the file is stored at the vendor |

Think of a compiler with two front ends: a picture and a string both become the same intermediate form, tokens. The comparison stops at loss. A compiler's front end is exact. This one shrinks and guesses, and does not reliably say where it was unsure.

## Code along

Replace each gap marked `____` and press **Run**.

### Step 1: count the tokens of an image

<py-cell id="s1-tokens" title="Step 1 · image_tokens" uses="doc_inputs">
<script type="text/x-python" data-part="starter">
import math

def image_tokens(width, height):
    columns = ____          # 28-pixel patches across. A partly covered patch counts
    rows = ____             # and down
    return columns * rows

for w, h in [(200, 200), (1000, 1000), (1920, 1080), (4032, 3024)]:
    print(f"{w} x {h}: {image_tokens(w, h):,} tokens")
</script>
<script type="text/x-python" data-part="solution">
import math

def image_tokens(width, height):
    columns = math.ceil(width / 28)          # 28-pixel patches across. A partly covered patch counts
    rows = math.ceil(height / 28)            # and down
    return columns * rows

for w, h in [(200, 200), (1000, 1000), (1920, 1080), (4032, 3024)]:
    print(f"{w} x {h}: {image_tokens(w, h):,} tokens")
</script>
<script type="text/x-python" data-part="check">
_got = image_tokens(200, 200)
assert isinstance(_got, int), f"image_tokens(200, 200) returned {_got!r}, which is not a whole number. Tokens are whole patches: round each side up with math.ceil(width / 28) before you multiply."
assert _got not in (49, 56), "200 / 28 = 7.14 was rounded down to 7. The 8th patch is only partly covered and still counts. Use math.ceil on both sides."
assert _got != 52, "image_tokens(200, 200) is 52: you divided the AREA by 28 x 28. Round each side up on its own, then multiply: 8 x 8 = 64."
assert _got == 64, f"A 200 x 200 image is 8 patches each way: 64 tokens, the number in Anthropic's table. You returned {_got}."
_got = image_tokens(1920, 1080)
assert _got != 4761, "4761 is 69 x 69: the width was used for both sides. The rows come from the height."
assert _got == 2691, f"A 1920 x 1080 image is 69 x 39 = 2,691 patches. You returned {_got}."
assert image_tokens(28, 28) == 1 and image_tokens(29, 28) == 2, "One pixel more than a whole patch starts a new patch: 28 x 28 is 1 token and 29 x 28 is 2."
</script>
<div data-hint><code>math.ceil(7.14)</code> is 8. The number of patches across is <code>math.ceil(width / 28)</code>.</div>
<div data-hint>The rows are the same with the height: <code>math.ceil(height / 28)</code>.</div>
</py-cell>

The last is the phone photo: 15,552 tokens if nothing shrank it. Step 2 is why that never happens.

### Step 2: the resize, and the price

`resized` is supplied. It is Anthropic's published search, shortened, for the largest size of the same shape that passes **your** `fits`, and the full script shows it. The limits (pixels, tokens) are 1568, 1568 on the standard tier and 2576, 4784 on the high one. You write the second half of `fits`, and the price.

<py-cell id="s2-resize" title="Step 2 · fits, and the cost" uses="doc_inputs" needs="s1-tokens">
<script type="text/x-python" data-part="setup">
def resized(w, h, tier="standard"):
    return largest_that_fits(w, h, lambda a, b: fits(a, b, *TIERS[tier]))

def print_costs(w, h):
    print(f"{w} x {h}")
    for tier, price in [("standard", 1), ("high", 4)]:
        rw, rh = resized(w, h, tier)
        tokens = image_tokens(rw, rh)
        print(f"  {tier:8} {rw} x {rh}  {tokens:,} tokens  ${cost_per_1000(tokens, price):.2f} per 1,000")
</script>
<script type="text/x-python" data-part="starter">
import math

def fits(w, h, max_edge, max_tokens):
    padded_w = math.ceil(w / 28) * 28        # the API pads up to whole patches
    padded_h = math.ceil(h / 28) * 28
    edges_ok = padded_w <= max_edge and padded_h <= max_edge
    tokens_ok = ____                         # the second limit: at most max_tokens
    return edges_ok and tokens_ok

def cost_per_1000(tokens, dollars_per_million):
    return ____                              # dollars for 1,000 images of that many tokens each

for w, h in [(1000, 1000), (1920, 1080), (3840, 2160), (4032, 3024)]:
    print_costs(w, h)                        # supplied: standard at $1 per million, high at $4
</script>
<script type="text/x-python" data-part="solution">
import math

def fits(w, h, max_edge, max_tokens):
    padded_w = math.ceil(w / 28) * 28        # the API pads up to whole patches
    padded_h = math.ceil(h / 28) * 28
    edges_ok = padded_w <= max_edge and padded_h <= max_edge
    tokens_ok = image_tokens(w, h) <= max_tokens   # the second limit: at most max_tokens
    return edges_ok and tokens_ok

def cost_per_1000(tokens, dollars_per_million):
    return tokens * 1000 * dollars_per_million / 1_000_000   # dollars for 1,000 images

for w, h in [(1000, 1000), (1920, 1080), (3840, 2160), (4032, 3024)]:
    print_costs(w, h)                        # supplied: standard at $1 per million, high at $4
</script>
<script type="text/x-python" data-part="check">
assert fits(1000, 1000, 1568, 1568) is True, "A 1000 x 1000 image is 1,296 tokens, so it fits the standard tier. Your fits says it does not. Compare image_tokens(w, h) with max_tokens."
assert resized(1920, 1080) != (1568, 882), "resized(1920, 1080) is (1568, 882): only the long side was limited. That size is 56 x 32 = 1,792 tokens, over the 1,568 token limit. tokens_ok must compare image_tokens(w, h) with max_tokens."
assert fits(1568, 784, 1568, 1568) is True, "A 1568 x 784 image is 56 x 28 = exactly 1,568 tokens. 'At most 1,568' includes 1,568: use <=, not <."
assert resized(1920, 1080) == (1456, 819), f"A 1920 x 1080 screenshot becomes 1456 x 819 on the standard tier, in Anthropic's table. You returned {resized(1920, 1080)}."
assert resized(1075, 1520) == (924, 1307), f"Anthropic's A4 example: 1075 x 1520 has both sides under 1,568 and is still resized, to 924 x 1307, because it is 2,145 tokens. You returned {resized(1075, 1520)}."
assert resized(3840, 2160, "high") == (2576, 1449), f"On the high-resolution tier a 3840 x 2160 image becomes 2576 x 1449. You returned {resized(3840, 2160, 'high')}."
_c = cost_per_1000(1296, 4)
assert not abs(_c - 0.005184) < 1e-9, "That is the price of ONE image. Multiply by 1,000 images."
assert abs(_c - 5.184) < 1e-9, f"1,000 images of 1,296 tokens at $4 per MILLION tokens are 1,296 x 1,000 x 4 / 1,000,000 = $5.18, the figure on Anthropic's page. You returned {_c}."
</script>
<div data-hint>The second limit is on the token count of the image itself: <code>image_tokens(w, h) &lt;= max_tokens</code>.</div>
<div data-hint>Tokens for one image, times 1,000 images, times dollars per million, divided by a million: <code>tokens * 1000 * dollars_per_million / 1_000_000</code>.</div>
</py-cell>

On the standard tier the 4K screenshot and the photo both come to $1.56 a thousand. On the high tier the photo is $18.96: three times the tokens at four times the price.

**Resize before you send.** The upload is smaller, and you can see what is left. Better, crop to the table first, and each digit keeps more pixels under the same ceiling. But Anthropic warns against "cropping out key visual context solely to enlarge the text". <claim-tag kind="documented"></claim-tag>

### Step 3: check the table in code

A model has read the invoice and returned a table as JSON: rows, a subtotal, the tax and a total. Before your program uses it, check everything the document says twice. Each amount is a quantity times a price, the rows add up to the subtotal, and the subtotal plus tax is the total.

The four wrong tables below were typed by hand, with one mistake each.

<py-cell id="s3-validate" title="Step 3 · check_invoice" uses="doc_inputs">
<script type="text/x-python" data-part="starter">
def close(a, b):
    return abs(a - b) < 0.005     # to the cent

def check_invoice(x):
    problems = []
    for i, row in enumerate(x["rows"], start=1):
        if any(row.get(k) is None for k in ("item", "qty", "unit", "amount")):
            problems.append(f"row {i}: a cell is empty")
            continue
        if not close(____, row["amount"]):                       # what should this row's amount be?
            problems.append(f"row {i} ({row['item']}): {row['qty']} x {row['unit']} is not {row['amount']}")
    amounts = [row["amount"] for row in x["rows"] if row.get("amount") is not None]
    if not close(sum(amounts), ____):                            # which line must the rows add up to?
        problems.append(f"the rows add up to {sum(amounts):.2f}, the subtotal says {x['subtotal']:.2f}")
    if not close(____, x["total"]):                              # and what must the total be?
        problems.append(f"subtotal + tax is {x['subtotal'] + x['tax']:.2f}, the total says {x['total']:.2f}")
    return problems

print("the correct table:", check_invoice(EXTRACT_GOOD) or "no contradiction")
for name, table in list(WRONG.items())[:4]:
    print(f"{name}: {check_invoice(table) or 'NOT CAUGHT'}")
</script>
<script type="text/x-python" data-part="solution">
def close(a, b):
    return abs(a - b) < 0.005     # to the cent

def check_invoice(x):
    problems = []
    for i, row in enumerate(x["rows"], start=1):
        if any(row.get(k) is None for k in ("item", "qty", "unit", "amount")):
            problems.append(f"row {i}: a cell is empty")
            continue
        if not close(row["qty"] * row["unit"], row["amount"]):   # what should this row's amount be?
            problems.append(f"row {i} ({row['item']}): {row['qty']} x {row['unit']} is not {row['amount']}")
    amounts = [row["amount"] for row in x["rows"] if row.get("amount") is not None]
    if not close(sum(amounts), x["subtotal"]):                   # which line must the rows add up to?
        problems.append(f"the rows add up to {sum(amounts):.2f}, the subtotal says {x['subtotal']:.2f}")
    if not close(x["subtotal"] + x["tax"], x["total"]):          # and what must the total be?
        problems.append(f"subtotal + tax is {x['subtotal'] + x['tax']:.2f}, the total says {x['total']:.2f}")
    return problems

print("the correct table:", check_invoice(EXTRACT_GOOD) or "no contradiction")
for name, table in list(WRONG.items())[:4]:
    print(f"{name}: {check_invoice(table) or 'NOT CAUGHT'}")
</script>
<script type="text/x-python" data-part="check">
_good = check_invoice(EXTRACT_GOOD)
assert not any("add up" in p for p in _good), f"The correct table was reported as wrong: {_good}. Its rows add up to 195.00, which is the SUBTOTAL. The total also holds the tax."
assert not any("subtotal + tax" in p for p in _good), f"The correct table was reported as wrong: {_good}. The total is x['subtotal'] + x['tax']."
assert _good == [], f"The correct table should give no problems. You returned {_good}. A row's amount should be row['qty'] * row['unit']."
for _table, _part, _why in [(EXTRACT_DIGIT, "row 2", "HUB was read as 8 x 18.00, which is not 54.00"),
                            (EXTRACT_DROPPED, "157.00", "the CASE row is missing, so the rows add up to 157.00"),
                            (EXTRACT_TOTAL, "274.50", "the total was read as 274.50"),
                            (EXTRACT_HOLE, "empty", "row 3 has an empty cell")]:
    _p = check_invoice(_table)
    assert any(_part in p for p in _p), f"Not caught: {_why}. Your check returned {_p}."
</script>
<div data-hint>A row's amount should be the quantity times the unit price: <code>row["qty"] * row["unit"]</code>.</div>
<div data-hint>The rows add up to <code>x["subtotal"]</code>. The total should be <code>x["subtotal"] + x["tax"]</code>.</div>
</py-cell>

All four are caught. The validator never looked at the invoice. It only compared the table with itself, which is also its limit, as the second experiment shows.

## Break it

<break-it id="b1">

**Experiment 1: shrink the scan.** Page 2 of the PDF is a picture of 288 × 176 pixels, and each digit on it takes 12 × 16. The cell makes the picture 2, 4 and 6 times smaller: each block of pixels becomes one pixel with the average ink. Then it compares the ten digits with each other.

<predict-q id="b1-p" kind="choice">

Six times smaller, each digit is 2 × 3 pixels. Force every pixel to black or white. How many different shapes are left among the ten digits?

- Ten: every digit is still its own shape
- Seven
- <span data-correct>Three</span>
- One: all ten look the same

</predict-q>

<py-cell id="b1-cell" uses="doc_inputs">
<script type="text/x-python" data-part="starter">
scan = page_picture(TINY_PDF, 2)
total = [row[-72:] for row in scan[-16:]]             # the pixels of "214.50"

for factor in (1, 2, 4, 6):
    small = shrink(scan, factor)
    w, h, margin, shapes = digits_after_shrink(factor)
    tokens = image_tokens(len(small[0]), len(small))
    print(f"{factor}x smaller: {len(small[0])} x {len(small)} px, {tokens} tokens")
    print(f"   a digit is {w} x {h}, closest two differ by {margin:.2f}")
    print(f"   shapes: {' '.join(shapes)}")

for factor in (2, 4, 6):
    print()
    print(f"214.50, {factor}x smaller:")
    show(shrink(total, factor))
</script>
</py-cell>

<div slot="why">

**Three.** At 2 × 3 pixels, in black and white, `1 2 3 4 7 8 9` are one shape, `0` and `6` are another, and `5` is alone. The picture went from 77 tokens to 4 on the way.

In grey they are still ten different pictures. But the two most similar differ by 1.00 at full size (full ink against bare paper) and by only 0.11 here, which blur or a shadow could hide.

A model cannot read what the pixels no longer hold, and may still write a number. But this is a toy: our own font, shrunk by averaging, with no model. It shows the direction, not the size at which a real model starts to misread. Measuring that is [Getting data in 2: tables, scans, OCR and vision models](#/l/9-rag/tables-scans-and-ocr).

</div>
</break-it>

<break-it id="b2">

**Experiment 2: wrong tables that pass.** Three more hand-made tables join the four you have seen. The invoice number read as 2047, not 2041. The item `CABLE` read as `GABLE`. And in the row `CASE`, the quantity 1 and the unit price 38.00 changed places.

<predict-q id="b2-p" kind="choice">

How many of those three new mistakes does your validator catch?

- All three
- Two
- One
- <span data-correct>None</span>

</predict-q>

<py-cell id="b2-cell" uses="doc_inputs" needs="s3-validate">
<script type="text/x-python" data-part="starter">
caught = 0
for name, table in WRONG.items():
    problems = check_invoice(table)
    caught += bool(problems)
    print(f"{'caught    ' if problems else 'NOT CAUGHT'}  {name}")
print()
print(f"{caught} of {len(WRONG)} caught")
</script>
</py-cell>

<div slot="why">

**None. 4 of 7 caught.** The validator can only catch a mistake in something the document says twice. An amount is said twice: as a number, and as quantity times price. The invoice number and the item name are said once, so nothing contradicts a wrong one. And 38 × 1.00 is still 38.00, so the swap leaves every sum intact with two cells wrong.

"No contradiction found" is weaker than "correct". Fields with nothing to check against need something else:

- **A second reading.** If the page has a text layer, every value the model returned should appear in it. Go deeper builds that check. It catches `2047` and `GABLE` and still misses the swap.
- **A known list**: an invoice number that should exist in your orders table.
- **A person, for a sample**, and a set of documents with known answers: [Your first eval](#/l/8-building/first-eval).

</div>
</break-it>

## In real models

What lasts, across the three vendors read for this lesson:

- **An image becomes tokens by a published rule**, so you can estimate the count before you send anything.
- **Detail has a ceiling.** Past it, more pixels cost upload time and are never read.
- **A PDF page is a picture, text, or both.** Which one decides the cost and what can go wrong.
- **The output is a claim.** Anthropic's page ends its list of limits with: "Always carefully review and verify Claude's image interpretations, especially for high-stakes use cases." <claim-tag kind="documented"></claim-tag>

<right-now checked="2026-12-26">

**Three vendors, three rules.** Anthropic's pages were read in full. OpenAI's and Google's rows were checked against the full text of their pages. All three change often, so open the page before you rely on a number. <claim-tag kind="documented"></claim-tag>

| | Anthropic (Claude) | OpenAI (GPT) | Google (Gemini 4 and 3) |
|---|---|---|---|
| Unit | a 28 × 28 pixel patch, one token each | a 32 × 32 pixel patch, times a multiplier for the model. Some models count 512-pixel tiles | a budget for each image, set by a resolution level |
| Ceiling | 1,568 tokens, or 4,784 on "Claude 4.7 and later models" | a patch budget that depends on the model and the `detail` setting | about 280, 560, 1,120 or 2,240 tokens by level |
| Over it | shrunk, keeping its shape | shrunk to the budget. An image still over 30,000 patches is rejected | the level's budget is the most one image gets |
| A PDF page | a picture and the extracted text | a picture and the extracted text | a picture. Whether extracted text is added and billed differs by model |
| Cost of a PDF page | text "typically uses 1,500–3,000 tokens", picture "at most 1,568 visual tokens" | no figure given | about 280, 560 (default) or 1,120 tokens, plus text on some models |

**On Anthropic's API** the three forms look like this. A PDF uses the same three sources in a block of type `document`.

```json
{"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": "..."}}
{"type": "image", "source": {"type": "url", "url": "https://..."}}
{"type": "image", "source": {"type": "file", "file_id": "file_..."}}
```

- **One image:** JPEG, PNG, GIF (first frame only) or WebP, at most 8000 × 8000 pixels, and 10 MB as base64. Over 20 images or documents in a request, keep each side to 3,000 pixels or less.
- **Images in a request:** 600, or 100 on a model with a 200k-token context window. The whole request may be 128 MB.
- **Uploaded files:** 500 MB each. Uploading is free, and the content is billed as input tokens in each request that uses it. The Files API has needed no beta header since 19 August 2026.

**Prices used here:** Claude Haiku 4.5 at $1 and Claude Opus 5.6 at $4 per million input tokens. Claude Haiku 5.5 is $0.10 for prompts up to 100,000 tokens and $0.50 above that, so one long PDF can move a request to the higher price.

The pages are linked under Resources.

</right-now>

### What the vendors say these models do badly

These are the vendors' own lists, not our tests. <claim-tag kind="documented"></claim-tag>

- **Small, poor or rotated images.** Anthropic: Claude "might hallucinate or make mistakes when interpreting low-quality, rotated, or very small images under 200 pixels". OpenAI lists small text and rotated content.
- **Counting.** Both say counts are approximate.
- **Exact positions.** Both list them.
- **Non-Latin text, and charts told apart by line style.** On OpenAI's list only.

A table is small text, at exact positions, that must be complete. It leans on the first three at once. Anthropic says its PDF support has the same limits.

### One team that sends both

<wild-card id="alan-ocr-text-plus-image" ask></wild-card>

**What to do with this as an engineer**

1. Compute an image's tokens before you send it. Crop, then resize to the ceiling yourself, and look at the image you actually send.
2. Find out which PDF pages have a text layer. One file can mix typed and scanned pages, so decide per page.
3. Ask for the table as JSON of a fixed shape, and run every check the document allows.
4. Send tables with a contradiction, and a random sample of passes, to a person.
5. Keep the original file and log the size you sent. A later model may have a higher ceiling.

## Go deeper

### The whole resize rule

Three details of Anthropic's rule matter in practice. <claim-tag kind="documented"></claim-tag>

- **The token limit usually decides.** "The edge limit takes over only for elongated images such as panoramas or tall phone screenshots." In the box under Play, **Panorama** shows it.
- **An image under 1,568 pixels on both sides can still be resized.** An A4 page scanned at 130 DPI is 1075 × 1520 pixels. That is 39 × 55 = 2,145 tokens, so it becomes 924 × 1307. Your step 2 check used this case.
- **Padding.** After the resize the API pads the bottom and right edges to a multiple of 28 pixels. Padding holds no content. It is why the count rounds up.

**Make the silent resize loud.** An image block can carry `"transformations": {"oversized_image": "error"}`. If that image would be resized, the request fails with a 400 error that names the largest size that fits. <claim-tag kind="documented"></claim-tag>

**The tier comes with the model.** A model upgrade can raise your image bill up to about three times with no change in your code, because the same image is no longer shrunk as far. If the task does not need the detail, downsample before sending. You give up the extra detail of the higher tier, which Anthropic says helps with computer use, screenshot understanding and dense documents. You keep the lower bill and a smaller upload.

### Exercise: a second check, against the text layer

A text layer is an independent reading of every character. So every value the model returned should be somewhere in it. `grounded` returns the values that are not. Two helpers are supplied: `values_of(x)` lists the filled values of the table, and `words_and_numbers(cells)` returns the words on the page and the set of the numbers among them. It raises an error when there is no text layer.

<py-cell id="d1-grounded" title="Exercise · is every value in the text layer?" uses="doc_inputs">
<script type="text/x-python" data-part="starter">
def grounded(x, cells):
    words, numbers = words_and_numbers(cells)
    missing = []
    for v in values_of(x):
        if isinstance(v, str):
            found = ____                     # a text value: is it one of the words?
        else:
            found = ____                     # a number: is it one of the numbers?
        if not found:
            missing.append(v)
    return missing

page_1 = text_layer(TINY_PDF)[0]
print("the correct table:", grounded(EXTRACT_GOOD, page_1) or "all values found")
for name, table in WRONG.items():
    print(f"{name}: {grounded(table, page_1) or 'all values found'}")
</script>
<script type="text/x-python" data-part="solution">
def grounded(x, cells):
    words, numbers = words_and_numbers(cells)
    missing = []
    for v in values_of(x):
        if isinstance(v, str):
            found = v in words               # a text value: is it one of the words?
        else:
            found = float(v) in numbers      # a number: is it one of the numbers?
        if not found:
            missing.append(v)
    return missing

page_1 = text_layer(TINY_PDF)[0]
print("the correct table:", grounded(EXTRACT_GOOD, page_1) or "all values found")
for name, table in WRONG.items():
    print(f"{name}: {grounded(table, page_1) or 'all values found'}")
</script>
<script type="text/x-python" data-part="check">
_page = text_layer(TINY_PDF)[0]
_got = grounded(EXTRACT_GOOD, _page)
assert 38 not in _got and 8 not in _got, f"The correct table was reported as missing {_got}. The amount 38.0 is the word '38.00' on the page: compare numbers as numbers, with float(v) in numbers."
assert _got == [], f"Every value of the correct table is in the text layer. You returned {_got}. A text value is found when v in words."
for _table, _want in [(EXTRACT_NUMBER, ["2047"]), (EXTRACT_NAME, ["GABLE"]), (EXTRACT_TOTAL, [274.5])]:
    assert grounded(_table, _page) == _want, f"{_want[0]} is nowhere on the page. You returned {grounded(_table, _page)}."
</script>
<div data-hint>For a text value: <code>v in words</code>.</div>
<div data-hint>For a number: <code>float(v) in numbers</code>. Comparing <code>str(v)</code> with the words fails, because <code>str(38.0)</code> is <code>"38.0"</code> and the page says <code>38.00</code>.</div>
</py-cell>

This check catches three tables: the wrong total, the invoice number and the name. It misses the HUB quantity read as 8, because an 8 is on the page in another row. Together with arithmetic it catches 6 of the 7. The swap passes both: every value is real and every sum holds. And a scan has no text layer, so there you are left with arithmetic, known lists and people.

### Exercise: OpenAI's patch rule

OpenAI covers the image with 32 × 32 patches. Over the model's patch budget, the image is scaled down and counted again. The count is multiplied by the model's multiplier and rounded up. For `gpt-6-astra` with detail `high` the budget is 2,500 and the multiplier 1.2. <claim-tag kind="documented"></claim-tag>

<py-cell id="d2-openai" title="Exercise · patches times a multiplier" uses="doc_inputs">
<script type="text/x-python" data-part="starter">
import math

def openai_tokens(w, h, multiplier=1.2):      # for images inside the patch budget
    return ____

for w, h in [(1024, 1024), (1280, 720)]:
    print(f"{w} x {h}: OpenAI {openai_tokens(w, h):,}, Anthropic {image_tokens(w, h):,}")
</script>
<script type="text/x-python" data-part="solution">
import math

def openai_tokens(w, h, multiplier=1.2):      # for images inside the patch budget
    return math.ceil(math.ceil(w / 32) * math.ceil(h / 32) * multiplier)

for w, h in [(1024, 1024), (1280, 720)]:
    print(f"{w} x {h}: OpenAI {openai_tokens(w, h):,}, Anthropic {image_tokens(w, h):,}")
</script>
<script type="text/x-python" data-part="check">
_got = openai_tokens(1024, 1024)
assert _got != 1024, "1024 is the patch count. Multiply it by the model's multiplier."
assert _got == 1229, f"OpenAI's page: 1024 x 1024 is 1,024 patches, times 1.2 is 1228.8, rounded UP to 1,229. You returned {_got!r}."
assert openai_tokens(4096, 512) == 2458, f"OpenAI's page: 4096 x 512 is 2,048 patches, 2,458 tokens. You returned {openai_tokens(4096, 512)!r}."
assert openai_tokens(33, 32) == 3, "33 x 32 is 2 patches, 2.4, so 3 tokens. Round each side up first, then the product."
</script>
<div data-hint>Patches: <code>math.ceil(w / 32) * math.ceil(h / 32)</code>. Then the multiplier, then one more <code>math.ceil</code>.</div>
</py-cell>

The same square image is 1,229 tokens by one rule and 1,369 by the other. Tokens of different vendors are not the same unit, so compare dollars. The full script adds the budget step.

### What a long PDF costs

Multiply out Anthropic's two figures for a page.

<py-cell id="d3-pdf-cost" title="A 100-page PDF">
<script type="text/x-python" data-part="starter">
pages = 100
low, high = pages * 1500, pages * (3000 + 1568)
print(f"{pages} pages: {low:,} to {high:,} input tokens")
for price in (0.50, 4):
    print(f"   at ${price:.2f} per million: ${low * price / 1e6:.2f} to ${high * price / 1e6:.2f} a request")
</script>
</py-cell>

- **A hundred pages can be more than 450,000 tokens.** So the page limit is 600, but 100 when the model's [[context window|context-window]] is under 1M tokens, and dense PDFs "can fill the context window before reaching the page limit". The low figure leaves the pictures out, because the page gives only their upper limit. The $0.50 is Claude Haiku 5.5's price for prompts over 100,000 tokens, which this is.
- **You pay it on every request that includes the file.** Send only the pages you need: see [Getting data in 1: PDFs](#/l/9-rag/parsing-pdfs). For a document asked about many times, [[prompt caching|prompt-caching]] bills a repeated start of a request at a fraction of the price.
- **File size does not set the token count.** The PNG in the optional real-request cell further down is about 5,000 bytes and 1,161 tokens. A photo of 5,000,000 bytes is at most 1,568 on the standard tier.

### Base64, URL or upload

Tokens are the same in all three. Only the transport differs. Base64 suits one small request. A URL fails if the vendor cannot fetch it, or if your organisation has switched URL sources off. An upload suits a large or often used file, and fails once the file has expired or been deleted. Two rules for uploads come from Anthropic's Files page. <claim-tag kind="documented"></claim-tag>

- **A file id is not a permission.** "Any API key with access to a workspace can access any files uploaded to that workspace." So: "Never accept `file_id` values from end users or other untrusted sources". Keep the mapping from your users to their files on your server.
- **An upload is storage.** Files stay until you delete them, unless you set `expires_in_seconds` at upload (1 hour to 90 days), and the Files API is not eligible for zero data retention. If your documents are invoices or medical forms, someone must own the deleting. Google's Files API deletes files after 48 hours.

### Exercise: send the picture for real (optional, needs a key)

This cell sends a PNG of the invented invoice to Claude with your own key, asks for the table as JSON, and runs your two checks on the reply. **We never ran it with a key**, so there is no answer here to compare with yours.

**What it costs.** One request to `claude-haiku-5-5`: about 1,300 input tokens, 1,161 of them visual, and at most 1,024 output tokens. At $0.10 and $0.50 per million that is under $0.001. Use a personal key with a spending limit.

<api-key provider="anthropic"></api-key>

<py-cell id="d4-real" title="One real request with a picture" uses="doc_inputs" llm="anthropic" needs="s3-validate,d1-grounded">
<script type="text/x-python" data-part="starter">
import base64, json

png = png_bytes(render(INVOICE_LINES, scale=8), border=24)
question = ('Extract this invoice. Reply with JSON only, in this shape: {"number": "...", "rows": [{"item": "...", '
            '"qty": 0, "unit": 0.0, "amount": 0.0}], "subtotal": 0.0, "tax": 0.0, "total": 0.0}')
message = {"role": "user", "content": [
    {"type": "image", "source": {"type": "base64", "media_type": "image/png",
                                 "data": base64.b64encode(png).decode("ascii")}},
    {"type": "text", "text": question}]}                 # the picture first, then the question

try:
    reply = chat([message], provider="anthropic", max_tokens=1024)
except LLMError as e:
    reply = None
    print("Nothing was read." if e.kind != "no_key" else "No Anthropic key, so nothing was sent.", e.message)

if reply:
    print(reply["model"], reply["usage"], reply["stop_reason"])
    text = reply["text"]
    try:
        table = json.loads(text[text.index("{"):text.rindex("}") + 1])
        print("arithmetic:", check_invoice(table) or "no contradiction")
        print("not in the text layer of page 1:", grounded(table, text_layer(TINY_PDF)[0]) or "all values found")
    except (ValueError, KeyError, TypeError) as e:
        print("The reply was not the JSON we asked for:", type(e).__name__, e)
        print(text[:300])
</script>
</py-cell>

If it works, change `scale=8` to `scale=2` and to `scale=1` and read what the checks say. One request is not a pattern: that needs many documents and a count. Better ways to get JSON are in [Structured output](#/l/8-building/structured-output).

### Other files, and what gets dropped

- **Plain text** (`.txt`, `.md`, `.csv`, code) is text already. Put it in the prompt. It has no characters to misread.
- **Office files.** Anthropic's document block does not take `.docx` or `.xlsx`: convert them to text or PDF first. OpenAI takes them, but does not pass on images or charts embedded in them, and reads only the first 1,000 rows of each sheet. <claim-tag kind="documented"></claim-tag>
- **Metadata.** Both say the model does not get it. A sideways phone photo often stores its rotation there. Anthropic's Coordinates page mentions "orientation correction" by its API. Rotate the pixels yourself and you need not depend on it.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The image bill tripled after a model upgrade | the new model is on the higher tier | compute tokens for your sizes on both tiers |
| Works for PDFs from one system, fails for scans | the scans have no text layer | count the strings in the text layer of each page |
| Columns are mixed up in the table | text-layer strings are in file order | look at the positions, or send the picture too |
| Requests get slower through a conversation | base64 images are resent every turn | measure the request body. Upload the file |

How patches enter the model next to word tokens is in [Multimodal models](#/l/14-beyond-text/multimodal-models). A full extractor, scored field by field, is [Project: document extraction](#/l/8-building/project-document-extraction).

### Harder exercises

1. Write `pixels_per_line(points, tier)` using `resized` on an A4 page scanned at 300 DPI (2480 × 3508 pixels, 8.27 inches wide). A point is 1/72 inch. Tabulate 5, 6, 8 and 10 points on both tiers. Your figure for 8 points on the standard tier should be 12.4.
2. A table fills the bottom third of that page. By what factor does cropping to it raise the pixels per line? Why is it not three?
3. Add a check that would catch the swap. What do you have to assume about quantities and prices, and when is that false?

### Interview questions

**A user says the model misreads the small print on their scans. They already raised the scan quality. What do you look at?**
The size after the vendor's resize, not the size sent. A 600 DPI and a 300 DPI page reach the model as the same number of pixels. Crop, split the page, or use a model with a higher ceiling.

**You extract invoice tables with a model. How do you know a table is right?**
Check everything the document states twice, values against the text layer where one exists, and ids against your own records. A pass means only that no contradiction was found, so add a person's sample and an eval set with known answers.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="ceil(width / 28) x ceil(height / 28), up to the model's ceiling; over it the API shrinks the image">

How many tokens is an image on Claude, and what happens to an image that is too big?

<div slot="answer">

One for each 28 × 28 pixel patch, both sides rounded up: 1000 × 1000 is 36 × 36 = 1,296. Each model has a ceiling (1,568 tokens on the standard tier, 4,784 on the high one). An image over it is shrunk, keeping its shape, before the model sees it.

</div>
</recall-q>
<recall-q id="r2">

A PDF page can reach a model as two different things. Name them, and what each one is good and bad at.

<div slot="answer">

The text layer: exact characters, but rows and columns can be lost. And a picture of the page: the layout is there, but characters can be misread. A scan has only the picture. Anthropic and OpenAI send both, and bill both.

</div>
</recall-q>
<recall-q id="r3">

Your validator checked an extracted invoice table and found nothing. What does that prove, and name one mistake it cannot catch.

<div slot="answer">

Only that no contradiction was found among the things the document says twice. It cannot catch a mistake in something said once, such as the invoice number or an item name, or two cells swapped so that every sum still holds. In the lesson it caught 4 of 7 hand-made wrong tables.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-vision,anthropic-vision-coordinates,anthropic-pdf-support,anthropic-files-api,openai-images-vision,openai-file-inputs,gemini-media-resolution,gemini-document-understanding,alan-llm-document-pipeline"></res-list>
