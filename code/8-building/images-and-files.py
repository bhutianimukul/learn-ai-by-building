"""Images, PDFs and files as input: what they cost in tokens, what the model can read,
and why an extracted table is checked in code.

Run:  python images-and-files.py           no key needed, nothing is sent anywhere
      python images-and-files.py --real    also sends ONE picture of an invented invoice to
                                           Anthropic, if ANTHROPIC_API_KEY is set, and checks
                                           the table that comes back (at most 1,024 output tokens)

Needs only the Python standard library, and code/_lib/doc_inputs.py and llm.py from this
repository.

The idea: a model reads tokens. A picture becomes tokens by a rule the vendor documents, so
the size of the picture decides the price, and the same rule decides how many pixels each
character has left when the model looks at it. A PDF page reaches the model as a picture,
as extracted text, or as both. Whatever comes back is a claim about the document, and a
claim is checked.

What is real here. The token rule and the table in doc_inputs.DOC_TABLE are Anthropic's,
copied from its "Vision" page on 2026-12-26. The invoice is invented. The PDF was built by
doc_inputs.py, byte by byte. The "extractions" with mistakes in them were typed by hand:
no model wrote them. No vision model runs in this file unless you pass --real, and the
makers of this course never ran it with a key, so it shows no model's reading of anything.

The steps. The lesson builds 1, 2 and 4 in Code along, shows 3 in The idea, 5 and 6 in
Break it, and 7 to 10 in Go deeper:
  1. image tokens from the documented rule
  2. the resize the API does for you, and what a thousand images cost
  3. a PDF page two ways: the text layer and the picture
  4. a validator for an extracted table
  5. shrink the picture until digits cannot be told apart
  6. wrong extractions that the validator cannot catch
  7. a second check: is every value in the text layer?
  8. OpenAI's patch rule, against the three examples on its page
  9. what a long PDF costs, and base64 size
 10. --real: one request with a picture, checked by 4 and 7
"""

import base64
import itertools
import json
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from doc_inputs import (DOC_TABLE, EXTRACT_GOOD, EXTRACT_SWAP, INVOICE, INVOICE_LINES, TIERS, TINY_PDF, WRONG,
                        glyph_picture, page_picture, png_bytes, render, show, shrink, text_layer)


# ----- 1. image tokens ----------------------------------------------------------------------

def image_tokens(width, height):
    """Anthropic's rule: one visual token for each 28x28 pixel patch. A patch that is only
    partly covered still counts, so both divisions round UP."""
    return math.ceil(width / 28) * math.ceil(height / 28)


# ----- 2. the resize the API does, and the price ---------------------------------------------

def fits(w, h, max_edge, max_tokens):
    """Does an image of this size pass both of a model's limits, without being resized?"""
    padded_w = math.ceil(w / 28) * 28            # the API pads up to whole patches
    padded_h = math.ceil(h / 28) * 28
    return padded_w <= max_edge and padded_h <= max_edge and image_tokens(w, h) <= max_tokens


def resized(w, h, tier="standard"):
    """The size the API scales an image down to: the largest size with the same shape that
    fits both limits. This is Anthropic's reference implementation with shorter names."""
    max_edge, max_tokens = TIERS[tier]
    if fits(w, h, max_edge, max_tokens):
        return (w, h)
    if h > w:                                    # solve the wide case, then swap back
        rh, rw = resized(h, w, tier)
        return (rw, rh)
    aspect = w / h
    lo, hi = 1, w                                # lo always fits, hi never fits
    while lo + 1 < hi:                           # binary search on the long edge
        mid = (lo + hi) // 2
        if fits(mid, max(round(mid / aspect), 1), max_edge, max_tokens):
            lo = mid
        else:
            hi = mid
    return (lo, max(round(lo / aspect), 1))


def cost_per_1000(tokens, dollars_per_million):
    """Dollars for a thousand images of that many tokens each."""
    return tokens * 1000 * dollars_per_million / 1_000_000


# ----- 3. a PDF page two ways ----------------------------------------------------------------

def rows_by_position(cells):
    """Rebuild rows from (x, y, string) cells: same y is the same row, higher y is higher on
    the page, and inside a row a smaller x is further left."""
    rows = {}
    for x, y, s in cells:
        rows.setdefault(y, []).append((x, s))
    return [[s for _, s in sorted(rows[y])] for y in sorted(rows, reverse=True)]


# ----- 4. a validator ------------------------------------------------------------------------

def close(a, b):
    """Money compared to the cent. Never use == on amounts that went through a division."""
    return abs(a - b) < 0.005


def check_invoice(x):
    """Every problem the arithmetic of the invoice can show. An empty list means "no
    contradiction found", which is weaker than "correct"."""
    problems = []
    for i, row in enumerate(x["rows"], start=1):
        if any(row.get(k) is None for k in ("item", "qty", "unit", "amount")):
            problems.append(f"row {i}: a cell is empty")
            continue
        if not close(row["qty"] * row["unit"], row["amount"]):
            problems.append(f"row {i} ({row['item']}): {row['qty']} x {row['unit']} is not {row['amount']}")
    amounts = [row["amount"] for row in x["rows"] if row.get("amount") is not None]
    if not close(sum(amounts), x["subtotal"]):
        problems.append(f"the rows add up to {sum(amounts):.2f}, the subtotal says {x['subtotal']:.2f}")
    if not close(x["subtotal"] + x["tax"], x["total"]):
        problems.append(f"subtotal + tax is {x['subtotal'] + x['tax']:.2f}, the total says {x['total']:.2f}")
    return problems


# ----- 5. shrink until digits collide --------------------------------------------------------

def tell_apart(factor):
    """Shrink each of the ten digits by `factor` and compare them.

    Returns (pixels wide, pixels high, margin, groups). `margin` is how far apart the two
    most similar digits still are: the largest difference in any one pixel, from 0.0 (the
    same picture) to 1.0 (one has full ink where the other has paper). `groups` are the
    digits that become the SAME picture when every pixel is forced to black or white."""
    small = {d: shrink(glyph_picture(d, scale=2), factor) for d in "0123456789"}

    def distance(a, b):
        return max(abs(p - q) for ra, rb in zip(small[a], small[b]) for p, q in zip(ra, rb))

    margin = min(distance(a, b) for a, b in itertools.combinations(small, 2))
    groups = {}
    for d, picture in small.items():
        black_white = tuple(tuple(p >= 0.5 for p in row) for row in picture)
        groups.setdefault(black_white, []).append(d)
    width, height = len(small["0"][0]), len(small["0"])
    return width, height, margin, sorted("".join(g) for g in groups.values())


# ----- 7. a second check: is every value in the text layer? ----------------------------------

def grounded(x, cells):
    """The values of an extraction that appear NOWHERE in the page's text layer.

    Numbers are compared as numbers, so 38 matches the string "38.00"."""
    words = [w for _, _, s in cells for w in s.split()]
    if not words:
        raise ValueError("this page has no text layer: there is nothing to compare with")
    numbers = set()
    for w in words:
        try:
            numbers.add(float(w))
        except ValueError:
            pass
    values = [x["number"], x["subtotal"], x["tax"], x["total"]]
    for row in x["rows"]:
        values += [row["item"], row["qty"], row["unit"], row["amount"]]
    missing = []
    for v in values:
        if v is None:
            continue
        found = (v in words) if isinstance(v, str) else (float(v) in numbers)
        if not found:
            missing.append(v)
    return missing


# ----- 8. OpenAI's patch rule ----------------------------------------------------------------

def openai_tokens(w, h, budget=2500, multiplier=1.2):
    """OpenAI's patch rule for the case its page works through: 32-pixel patches, a patch
    budget, and a multiplier. The defaults are the ones the page gives for gpt-6-astra with
    detail "high". The scaling step is our simplified reading: it reproduces the three
    examples on the page and may be off by a row or column of patches for other shapes."""
    patches = math.ceil(w / 32) * math.ceil(h / 32)
    if patches > budget:
        scale = math.sqrt(budget * 32 * 32 / (w * h))
        w, h = math.floor(w * scale), math.floor(h * scale)
        patches = math.ceil(w / 32) * math.ceil(h / 32)
    return math.ceil(patches * multiplier)


# ----- 9. what a long PDF costs --------------------------------------------------------------

def pdf_token_range(pages):
    """Anthropic's page gives 1,500 to 3,000 text tokens for a typical page and at most 1,568
    visual tokens for the picture of a page. Returns (low, high). The low end leaves the
    picture out, because the page gives only its upper limit."""
    return pages * 1500, pages * (3000 + 1568)


def main():
    print("1. image tokens: ceil(width / 28) x ceil(height / 28)")
    for w, h in [(200, 200), (1000, 1000), (1092, 1092)]:
        print(f"   {w} x {h}: {image_tokens(w, h):,} tokens")
    for (w, h), (_, standard_tokens), (high_size, high_tokens) in DOC_TABLE:
        if high_size is None:                    # the vendor's table says this size is not resized
            assert image_tokens(w, h) == high_tokens, (w, h)
    assert image_tokens(1, 1) == 1 and image_tokens(28, 28) == 1 and image_tokens(29, 28) == 2

    print("\n2. the resize, both tiers, and dollars for 1,000 images")
    print("   image          standard: size, tokens, $ at $1/M      high: size, tokens, $ at $4/M")
    for (w, h), (std_size, std_tokens), (high_size, high_tokens) in DOC_TABLE:
        s, hi = resized(w, h, "standard"), resized(w, h, "high")
        assert image_tokens(*s) == std_tokens and image_tokens(*hi) == high_tokens, (w, h)
        if (w, h) != (2000, 1500):               # see the note below
            assert s == (std_size or (w, h)) and hi == (high_size or (w, h)), (w, h)
        print(f"   {w:4} x {h:4}    {s[0]:4} x {s[1]:4}  {image_tokens(*s):5,}  ${cost_per_1000(image_tokens(*s), 1):5.2f}"
              f"            {hi[0]:4} x {hi[1]:4}  {image_tokens(*hi):5,}  ${cost_per_1000(image_tokens(*hi), 4):5.2f}")
    # One cell of the vendor's table differs from the vendor's own reference code: the table
    # prints 1269x952 for a 2000x1500 image on the standard tier, the code returns 1270x952.
    # Both sizes cost 1,564 tokens.
    assert resized(2000, 1500) == (1270, 952) and image_tokens(1269, 952) == image_tokens(1270, 952) == 1564
    assert resized(1075, 1520) == (924, 1307)                    # the A4 example on Anthropic's page
    assert abs(cost_per_1000(1296, 1) - 1.296) < 1e-9            # the page: "about $1.30"
    assert abs(cost_per_1000(1296, 4) - 5.184) < 1e-9            # the page: "about $5.18"
    assert abs(cost_per_1000(4784, 4) - 19.136) < 1e-9           # the page: "about $19.14"
    phone = resized(4032, 3024)
    print(f"   a 12-megapixel phone photo, 4032 x 3024: resized to {phone[0]} x {phone[1]}, "
          f"{image_tokens(*phone):,} tokens. Unresized it would be {image_tokens(4032, 3024):,}.")
    assert phone == (1270, 952) and image_tokens(*phone) == 1564 and image_tokens(4032, 3024) == 15552

    print("\n3. one PDF, two pages:", len(TINY_PDF), "bytes")
    layers = text_layer(TINY_PDF)
    for number, cells in enumerate(layers, start=1):
        picture = page_picture(TINY_PDF, number)
        size = f"{len(picture[0])} x {len(picture)} pixels" if picture else "none"
        print(f"   page {number}: {len(cells)} strings in the text layer, picture: {size}")
    assert [len(cells) for cells in layers] == [27, 0]
    print("   page 1, in file order:", [s for _, _, s in layers[0]][:12], "...")
    print("   page 1, by position:")
    for row in rows_by_position(layers[0]):
        print("     ", row)
    assert rows_by_position(layers[0])[2] == ["CABLE", "8", "3.50", "28.00"]
    assert rows_by_position(layers[0])[-1] == ["TOTAL", "214.50"]
    scan = page_picture(TINY_PDF, 2)
    assert scan == render(INVOICE_LINES, scale=2) and (len(scan[0]), len(scan)) == (288, 176)
    print("   page 2 is a picture. Its last line:")
    show(scan[-16:])

    print("\n4. the validator")
    print("   the correct table:", check_invoice(EXTRACT_GOOD) or "no contradiction")
    assert check_invoice(EXTRACT_GOOD) == []
    caught = {}
    for name, extraction in WRONG.items():
        caught[name] = check_invoice(extraction)
        print(f"   {name}: {caught[name] or 'NOT CAUGHT'}")
    assert [bool(p) for p in caught.values()] == [True, True, True, True, False, False, False]

    print("\n5. shrink the scan of page 2")
    for factor in (1, 2, 4, 6):
        w, h, margin, groups = tell_apart(factor)
        small = shrink(scan, factor)
        print(f"   {factor}x smaller: {len(small[0])} x {len(small)} pixels, {image_tokens(len(small[0]), len(small))} tokens, "
              f"a digit is {w} x {h}. Closest two digits differ by {margin:.2f}. In black and white: {groups}")
    assert image_tokens(288, 176) == 77 and image_tokens(48, 30) == 4
    assert tell_apart(2)[3] == list("0123456789") and tell_apart(4)[3] == list("0123456789")
    assert tell_apart(6)[3] == ["06", "1234789", "5"]
    assert [round(tell_apart(f)[2], 2) for f in (1, 2, 4, 6)] == [1.0, 1.0, 0.25, 0.11]
    print("   the total line, 6x smaller:")
    show(shrink(scan[-16:], 6))

    print("\n6. three wrong tables pass the arithmetic")
    for name in list(WRONG)[4:]:
        print("  ", name)

    print("\n7. a second check: is every value somewhere in the text layer of page 1?")
    for name, extraction in [("the correct table", EXTRACT_GOOD)] + list(WRONG.items()):
        print(f"   {name}: not in the text layer: {grounded(extraction, layers[0]) or 'nothing'}")
    assert grounded(EXTRACT_GOOD, layers[0]) == []
    assert grounded(WRONG["the invoice number misread (2041 -> 2047)"], layers[0]) == ["2047"]
    assert grounded(WRONG["a name misread (CABLE -> GABLE)"], layers[0]) == ["GABLE"]
    assert grounded(WRONG["the total misread (214.50 -> 274.50)"], layers[0]) == [274.5]
    assert grounded(WRONG["a digit misread (HUB qty 3 -> 8)"], layers[0]) == []      # an 8 exists elsewhere
    assert grounded(EXTRACT_SWAP, layers[0]) == [] and check_invoice(EXTRACT_SWAP) == []
    try:
        grounded(EXTRACT_GOOD, layers[1])
        raise AssertionError("page 2 has no text layer")
    except ValueError as e:
        print("   page 2:", e)

    print("\n8. OpenAI's patch rule, the three examples on its page (gpt-6-astra, detail high)")
    for (w, h), documented in [((1024, 1024), 1229), ((2048, 2048), 3000), ((4096, 512), 2458)]:
        print(f"   {w} x {h}: {openai_tokens(w, h):,} tokens")
        assert openai_tokens(w, h) == documented

    print("\n9. a 100-page PDF on Anthropic's API, from the two figures on its page")
    low, high = pdf_token_range(100)
    print(f"   between {low:,} and {high:,} input tokens")
    assert (low, high) == (150_000, 456_800)
    letter = resized(1700, 2200)
    print(f"   a US Letter page drawn at 1700 x 2200 fits the standard tier at {letter[0]} x {letter[1]}: "
          f"{image_tokens(*letter):,} tokens")
    assert letter == (952, 1232) and image_tokens(*letter) == 1496
    png = png_bytes(render(INVOICE_LINES, scale=8), border=24)
    encoded = base64.b64encode(png)
    print(f"   the scan as a PNG of 1200 x 752 pixels: {len(png):,} bytes, {len(encoded):,} as base64 "
          f"({len(encoded) / len(png):.2f} times), {image_tokens(1200, 752):,} tokens")
    assert image_tokens(1200, 752) == 1161 and len(encoded) == 4 * math.ceil(len(png) / 3)

    if "--real" in sys.argv:
        real(encoded.decode("ascii"), layers[0])


def real(png_base64, cells):
    """One request with a picture. Never run by the makers of this course."""
    from llm import LLMError, chat
    prompt = ('Extract this invoice. Reply with JSON only, in this shape: {"number": "...", "rows": [{"item": "...", '
              '"qty": 0, "unit": 0.0, "amount": 0.0}], "subtotal": 0.0, "tax": 0.0, "total": 0.0}')
    message = {"role": "user", "content": [
        {"type": "image", "source": {"type": "base64", "media_type": "image/png", "data": png_base64}},
        {"type": "text", "text": prompt}]}                       # the picture first, then the question
    print("\n10. one real request, with the picture of the invoice")
    try:
        reply = chat([message], provider="anthropic", max_tokens=1024)
    except LLMError as e:
        print(f"   nothing was read: {e.kind}: {e.message}")
        return
    print("   model:", reply["model"], " usage:", reply["usage"], " stop reason:", reply["stop_reason"])
    text = reply["text"]
    try:
        table = json.loads(text[text.index("{"):text.rindex("}") + 1])
        print("   arithmetic:", check_invoice(table) or "no contradiction")
        print("   not in the text layer:", grounded(table, cells) or "nothing")
    except (ValueError, KeyError, TypeError) as e:
        print("   the reply was not the JSON we asked for:", type(e).__name__, e)
        print("  ", text[:300])


if __name__ == "__main__":
    main()
