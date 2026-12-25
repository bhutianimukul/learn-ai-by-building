# Supplied for the lesson "Images, PDFs and files as input" (8-building/images-and-files).
#
# Four kinds of thing live here, and the lesson keeps them apart:
#
#   1. VENDOR RULES, written as code. `image_tokens` and `resized_size` follow the rule and
#      the reference implementation on Anthropic's pages "Vision" and "Coordinates and
#      bounding boxes", opened 2026-12-26. DOC_TABLE holds the numbers of the table printed
#      on the "Vision" page. The numbers in DOC_TABLE are the vendor's. Anything this file
#      computes is ours.
#   2. A DOCUMENT WE MADE. INVOICE is an invented invoice. TINY_PDF is a two-page PDF that
#      this file builds from it, byte by byte: page 1 has a text layer, page 2 is a
#      "scan" (one picture, no text). No scanner and no real company is involved.
#   3. A TOY PICTURE. `render` draws text with a 5x7 pixel font defined below, and `shrink`
#      makes a picture smaller by averaging blocks of pixels. It is arithmetic on a grid
#      of numbers. No vision model runs anywhere in this file.
#   4. HAND-MADE WRONG ANSWERS. The EXTRACT_* objects are what a table extracted from the
#      invoice could look like. We typed every one of them, with one mistake each. No
#      model wrote them. They exist to test a validator.
#
# Standard library only.
import math
import re
import struct
import zlib

# ---------- 1. the vendor's rule for image tokens (Anthropic, opened 2026-12-26) ----------

PATCH = 28                       # "Each patch is a 28x28-pixel block of the image"

# name -> (longest edge in pixels, most visual tokens). From the table on the "Vision" page.
TIERS = {"standard": (1568, 1568), "high": (2576, 4784)}

# The table on Anthropic's "Vision" page, copied: image size, then for each tier the size
# it is downsized to (None = "Not resized") and the visual tokens.
DOC_TABLE = [
    # (width, height), standard: (resized, tokens),      high: (resized, tokens)
    ((200, 200),   (None, 64),            (None, 64)),
    ((1000, 1000), (None, 1296),          (None, 1296)),
    ((1092, 1092), (None, 1521),          (None, 1521)),
    ((1920, 1080), ((1456, 819), 1560),   (None, 2691)),
    ((2000, 1500), ((1269, 952), 1564),   (None, 3888)),
    ((3840, 2160), ((1456, 819), 1560),   ((2576, 1449), 4784)),
]


def image_tokens(width, height):
    """Visual tokens of an image: one for each 28x28 patch, partly covered patches included."""
    return math.ceil(width / PATCH) * math.ceil(height / PATCH)


def largest_that_fits(width, height, fits):
    """The largest size of the same shape for which fits(w, h) is true. This is the search in
    Anthropic's reference implementation, with the same logic and shorter names. An image
    that already fits is returned unchanged."""
    if fits(width, height):
        return (width, height)
    if height > width:                               # solve the wide case, then swap back
        h, w = largest_that_fits(height, width, fits)
        return (w, h)
    aspect = width / height
    lo, hi = 1, width                                # lo always fits, hi never fits
    while lo + 1 < hi:                               # binary search on the long edge
        mid = (lo + hi) // 2
        if fits(mid, max(round(mid / aspect), 1)):
            lo = mid
        else:
            hi = mid
    return (lo, max(round(lo / aspect), 1))


def resized_size(width, height, max_edge=1568, max_tokens=1568):
    """The size Claude resizes an image to, before padding. Defaults: the standard tier."""
    def fits(w, h):
        return (math.ceil(w / PATCH) * PATCH <= max_edge
                and math.ceil(h / PATCH) * PATCH <= max_edge
                and image_tokens(w, h) <= max_tokens)
    return largest_that_fits(width, height, fits)


# ---------- 2. a document we made ----------

# An invented invoice. Every amount can be checked by hand:
#   8 x 3.50 = 28.00   3 x 18.00 = 54.00   12 x 6.25 = 75.00   1 x 38.00 = 38.00
#   28 + 54 + 75 + 38 = 195.00   10% of 195.00 = 19.50   195.00 + 19.50 = 214.50
INVOICE = {
    "number": "2041",
    "rows": [
        {"item": "CABLE", "qty": 8,  "unit": 3.50,  "amount": 28.00},
        {"item": "HUB",   "qty": 3,  "unit": 18.00, "amount": 54.00},
        {"item": "MOUNT", "qty": 12, "unit": 6.25,  "amount": 75.00},
        {"item": "CASE",  "qty": 1,  "unit": 38.00, "amount": 38.00},
    ],
    "subtotal": 195.00,
    "tax": 19.50,
    "total": 214.50,
}

# The invoice as lines of text, the way a person reads it: left to right, top to bottom.
INVOICE_LINES = [
    "INVOICE NO 2041",
    "",
    "ITEM   QTY  UNIT  AMOUNT",
    "CABLE    8  3.50   28.00",
    "HUB      3 18.00   54.00",
    "MOUNT   12  6.25   75.00",
    "CASE     1 38.00   38.00",
    "",
    "SUBTOTAL          195.00",
    "TAX 10%            19.50",
    "TOTAL             214.50",
]

# A 5x7 pixel font: 7 rows of 5 pixels for each character. "#" is ink.
_GLYPHS = """
0 .###. #...# #..## #.#.# ##..# #...# .###.
1 ..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.
2 .###. #...# ....# ...#. ..#.. .#... #####
3 .###. #...# ....# ..##. ....# #...# .###.
4 ...#. ..##. .#.#. #..#. ##### ...#. ...#.
5 ##### #.... ####. ....# ....# #...# .###.
6 ..##. .#... #.... ####. #...# #...# .###.
7 ##### ....# ...#. ..#.. .#... .#... .#...
8 .###. #...# #...# .###. #...# #...# .###.
9 .###. #...# #...# .#### ....# ...#. .##..
. ..... ..... ..... ..... ..... .##.. .##..
% ##... ##..# ...#. ..#.. .#... #..## ...##
A .###. #...# #...# ##### #...# #...# #...#
B ####. #...# #...# ####. #...# #...# ####.
C .###. #...# #.... #.... #.... #...# .###.
E ##### #.... #.... ####. #.... #.... #####
H #...# #...# #...# ##### #...# #...# #...#
I .###. ..#.. ..#.. ..#.. ..#.. ..#.. .###.
L #.... #.... #.... #.... #.... #.... #####
M #...# ##.## #.#.# #.#.# #...# #...# #...#
N #...# #...# ##..# #.#.# #..## #...# #...#
O .###. #...# #...# #...# #...# #...# .###.
Q .###. #...# #...# #...# #.#.# #..#. .##.#
S .#### #.... #.... .###. ....# ....# ####.
T ##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..
U #...# #...# #...# #...# #...# #...# .###.
V #...# #...# #...# #...# #...# .#.#. ..#..
X #...# #...# .#.#. ..#.. .#.#. #...# #...#
Y #...# #...# #...# .#.#. ..#.. ..#.. ..#..
"""
FONT = {" ": [[0] * 5 for _ in range(7)]}
for _line in _GLYPHS.strip().split("\n"):
    _ch, *_rows = _line.split()
    FONT[_ch] = [[1 if c == "#" else 0 for c in row] for row in _rows]

CELL_W, CELL_H = 6, 8            # one character: 5x7 pixels of glyph, 1 pixel of space right and below


def render(lines, scale=1):
    """Draw lines of text as a picture: a list of rows, each a list of 0 (paper) and 1 (ink).

    Every character takes a cell of 6x8 pixels at scale 1. `scale=3` draws each font pixel
    as a 3x3 block, the way a sharper scan of the same page would."""
    if isinstance(lines, str):
        lines = [lines]
    width = max(len(line) for line in lines) * CELL_W
    rows = []
    for line in lines:
        block = [[0] * width for _ in range(CELL_H)]
        for i, ch in enumerate(line):
            glyph = FONT[ch]
            for y in range(7):
                for x in range(5):
                    block[y][i * CELL_W + x] = glyph[y][x]
        rows.extend(block)
    if scale > 1:
        rows = [[p for p in row for _ in range(scale)] for row in rows for _ in range(scale)]
    return rows


def shrink(picture, factor):
    """Make a picture smaller by an integer factor: each block of factor x factor pixels
    becomes one pixel whose value is the average ink in the block (0.0 paper to 1.0 ink).
    Blocks at the right and bottom edge that hang over are filled with paper."""
    h, w = len(picture), len(picture[0])
    out = []
    for top in range(0, h, factor):
        row = []
        for left in range(0, w, factor):
            ink = sum(picture[y][x]
                      for y in range(top, min(top + factor, h))
                      for x in range(left, min(left + factor, w)))
            row.append(ink / (factor * factor))
        out.append(row)
    return out


def show(picture):
    """Print a picture with one character for each pixel: darker characters hold more ink."""
    shades = " .:+#"
    for row in picture:
        print("".join(shades[min(4, math.ceil(p * 4))] for p in row).rstrip())


def glyph_picture(ch, scale=1):
    """One character as a picture, in its 6x8 cell."""
    return render([ch], scale)


def digits_after_shrink(factor):
    """Shrink each of the ten digits (drawn at scale 2, as on page 2 of TINY_PDF) by
    `factor`, then compare them. Returns (pixels wide, pixels high, margin, shapes).

    `margin` is how far apart the two most similar digits still are: the largest difference
    in any one pixel, from 0.0 (the same picture) to 1.0 (full ink against bare paper).
    `shapes` groups the digits that become the SAME picture once every pixel is forced to
    black or white."""
    small = {d: shrink(glyph_picture(d, scale=2), factor) for d in "0123456789"}
    digits = list(small)
    margin = min(max(abs(p - q) for ra, rb in zip(small[a], small[b]) for p, q in zip(ra, rb))
                 for i, a in enumerate(digits) for b in digits[i + 1:])
    shapes = {}
    for d, picture in small.items():
        shapes.setdefault(tuple(tuple(p >= 0.5 for p in row) for row in picture), []).append(d)
    return len(small["0"][0]), len(small["0"]), margin, sorted("".join(g) for g in shapes.values())


def png_bytes(picture, border=0):
    """The picture as a real PNG file (8-bit grey, black ink on white paper), as bytes.
    `border` adds that many pixels of white paper on every side."""
    width = len(picture[0]) + 2 * border
    blank = [0.0] * width
    rows = ([blank] * border
            + [[0.0] * border + list(row) + [0.0] * border for row in picture]
            + [blank] * border)
    raw = b"".join(b"\x00" + bytes(round(255 * (1 - p)) for p in row) for row in rows)

    def chunk(kind, data):
        return (struct.pack(">I", len(data)) + kind + data
                + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF))

    header = struct.pack(">IIBBBBB", width, len(rows), 8, 0, 0, 0, 0)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header)
            + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))


# ---------- the PDF: built here, byte by byte ----------

# Where each cell of the table sits on the page, in PDF points (1/72 inch). The origin of a
# PDF page is its BOTTOM-left corner, so a larger y is higher up.
_COLUMNS = {"item": 72, "qty": 220, "unit": 290, "amount": 380}
_TOP, _LINE = 700, 22


def _page_one_cells():
    """The text cells of page 1 as (x, y, string), in the order a person reads them."""
    cells = [(72, _TOP + 2 * _LINE, "INVOICE NO " + INVOICE["number"])]
    y = _TOP
    cells += [(_COLUMNS[k], y, k.upper()) for k in ("item", "qty", "unit", "amount")]
    for row in INVOICE["rows"]:
        y -= _LINE
        cells += [(_COLUMNS["item"], y, row["item"]), (_COLUMNS["qty"], y, str(row["qty"])),
                  (_COLUMNS["unit"], y, f"{row['unit']:.2f}"), (_COLUMNS["amount"], y, f"{row['amount']:.2f}")]
    y -= _LINE
    for label, key in (("SUBTOTAL", "subtotal"), ("TAX 10%", "tax"), ("TOTAL", "total")):
        y -= _LINE
        cells += [(_COLUMNS["item"], y, label), (_COLUMNS["amount"], y, f"{INVOICE[key]:.2f}")]
    return cells


def _build_pdf():
    """A valid two-page PDF, written out by hand.

    Page 1 draws each cell of the table as text. The program that "made" this page drew it
    one COLUMN at a time, which a PDF allows: a page is a list of drawing commands, and the
    order of the commands is not the order a person reads in.
    Page 2 is a "scan": the same table as one 1-bit picture, and not one text command."""
    cells = _page_one_cells()
    by_column = sorted(cells, key=lambda c: (c[0], -c[1]))          # column by column, top to bottom
    text_ops = "\n".join(f"BT /F1 12 Tf 1 0 0 1 {x} {y} Tm ({s}) Tj ET" for x, y, s in by_column)

    picture = render(INVOICE_LINES, scale=2)
    h, w = len(picture), len(picture[0])
    hex_rows = []
    for row in picture:                                              # 1 bit per pixel, 0 = black ink
        bits = "".join("0" if p else "1" for p in row)
        bits += "1" * (-len(bits) % 8)
        hex_rows.append("".join(f"{int(bits[i:i + 8], 2):02X}" for i in range(0, len(bits), 8)))
    image_data = "\n".join(hex_rows) + ">"
    image_ops = f"q {w} 0 0 {h} 72 500 cm /Im1 Do Q"

    def stream(extra, data):
        return f"<< {extra}/Length {len(data)} >>\nstream\n{data}\nendstream"

    objects = [
        "<< /Type /Catalog /Pages 2 0 R >>",
        "<< /Type /Pages /Kids [3 0 R 6 0 R] /Count 2 >>",
        "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R "
        "/Resources << /Font << /F1 5 0 R >> >> >>",
        stream("", text_ops),
        "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 7 0 R "
        "/Resources << /XObject << /Im1 8 0 R >> >> >>",
        stream("", image_ops),
        stream(f"/Type /XObject /Subtype /Image /Width {w} /Height {h} /ColorSpace /DeviceGray "
               f"/BitsPerComponent 1 /Filter /ASCIIHexDecode ", image_data),
    ]
    out, offsets = "%PDF-1.4\n", []
    for number, body in enumerate(objects, start=1):
        offsets.append(len(out))
        out += f"{number} 0 obj\n{body}\nendobj\n"
    xref = len(out)
    out += f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n"
    out += "".join(f"{off:010d} 00000 n \n" for off in offsets)
    out += f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n"
    return out.encode("ascii")


TINY_PDF = _build_pdf()


def _objects(pdf):
    text = pdf.decode("latin-1")
    return {int(n): body for n, body in re.findall(r"(\d+) 0 obj\n(.*?)\nendobj", text, flags=re.S)}


def _pages(pdf):
    objs = _objects(pdf)
    pages_obj = next(body for body in objs.values() if "/Type /Pages" in body)
    kids = [int(n) for n in re.findall(r"(\d+) 0 R", re.search(r"/Kids \[(.*?)\]", pages_obj).group(1))]
    return objs, [objs[k] for k in kids]


def _stream(body):
    return body.split("stream\n", 1)[1].rsplit("\nendstream", 1)[0]


def text_layer(pdf):
    """The text commands of each page: a list with one entry for each page, each entry a list of
    (x, y, string) in the order the commands appear in the file.

    This reads only PDFs as simple as TINY_PDF: uncompressed, one string for each command, plain
    letters. Real PDFs compress their streams, place letters one by one and use their own
    character tables. Use a PDF library for those."""
    objs, pages = _pages(pdf)
    result = []
    for page in pages:
        content = _stream(objs[int(re.search(r"/Contents (\d+) 0 R", page).group(1))])
        found = re.findall(r"1 0 0 1 (\d+) (\d+) Tm \((.*?)\) Tj", content)
        result.append([(int(x), int(y), s) for x, y, s in found])
    return result


def page_picture(pdf, page_number):
    """The picture drawn on a page, as rows of 0 (paper) and 1 (ink), or None if the page
    draws no picture. Pages are numbered from 1."""
    objs, pages = _pages(pdf)
    found = re.search(r"/XObject << /\w+ (\d+) 0 R", pages[page_number - 1])
    if not found:
        return None
    body = objs[int(found.group(1))]
    width = int(re.search(r"/Width (\d+)", body).group(1))
    rows = []
    for line in _stream(body).rstrip(">").split("\n"):
        bits = "".join(f"{int(line[i:i + 2], 16):08b}" for i in range(0, len(line), 2))
        rows.append([1 - int(b) for b in bits[:width]])
    return rows


def words_and_numbers(cells):
    """The words on a page, and the set of those words that are numbers, so that the string
    "38.00" and the number 38 compare equal. A page with no text layer is an error."""
    words = [w for _, _, s in cells for w in s.split()]
    if not words:
        raise ValueError("this page has no text layer: there is nothing to compare with")
    numbers = set()
    for w in words:
        try:
            numbers.add(float(w))
        except ValueError:
            pass
    return words, numbers


def values_of(x):
    """Every filled value of an extracted invoice, in one list."""
    values = [x["number"], x["subtotal"], x["tax"], x["total"]]
    for row in x["rows"]:
        values += [row["item"], row["qty"], row["unit"], row["amount"]]
    return [v for v in values if v is not None]


# ---------- 4. hand-made extractions, each with one mistake ----------

def _copy(invoice=INVOICE, **changes):
    out = {**invoice, "rows": [dict(r) for r in invoice["rows"]]}
    out.update(changes)
    return out


EXTRACT_GOOD = _copy()

# Caught by arithmetic: the document says these things twice.
EXTRACT_DIGIT = _copy()                     # HUB quantity read as 8, not 3
EXTRACT_DIGIT["rows"][1]["qty"] = 8
EXTRACT_DROPPED = _copy()                   # the last row is missing
del EXTRACT_DROPPED["rows"][3]
EXTRACT_TOTAL = _copy(total=274.50)         # 214.50 read as 274.50
EXTRACT_HOLE = _copy()                      # a cell came back empty
EXTRACT_HOLE["rows"][2]["amount"] = None

# NOT caught by arithmetic: the document says these things once.
EXTRACT_NUMBER = _copy(number="2047")       # invoice number 2041 read as 2047
EXTRACT_NAME = _copy()                      # CABLE read as GABLE
EXTRACT_NAME["rows"][0]["item"] = "GABLE"
EXTRACT_SWAP = _copy()                      # CASE: quantity and unit price changed places
EXTRACT_SWAP["rows"][3]["qty"], EXTRACT_SWAP["rows"][3]["unit"] = 38, 1.00

WRONG = {
    "a digit misread (HUB qty 3 -> 8)": EXTRACT_DIGIT,
    "a row dropped (CASE)": EXTRACT_DROPPED,
    "the total misread (214.50 -> 274.50)": EXTRACT_TOTAL,
    "an empty cell (MOUNT amount)": EXTRACT_HOLE,
    "the invoice number misread (2041 -> 2047)": EXTRACT_NUMBER,
    "a name misread (CABLE -> GABLE)": EXTRACT_NAME,
    "two cells swapped (CASE qty and unit)": EXTRACT_SWAP,
}
