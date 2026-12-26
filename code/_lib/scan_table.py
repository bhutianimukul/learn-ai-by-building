# Supplied for the lesson "Getting data in 2: tables, scans, OCR and vision models" (9-rag/tables-scans-and-ocr).
#
#   1. A TABLE WE MADE. Fees of the invented company Brindle Lockers.
#   2. A TOY SCAN of it. `scan` draws the table with a pixel font, then flips pixels at random (speckle) and
#      can tilt the page. No scanner is involved.
#   3. A TOY OCR that really reads those pixels. It compares each letter's box with 36 known pictures and
#      takes the closest. Its mistakes are its own: nobody typed them. It is far simpler than a real OCR
#      program: it knows the font, and it is told where the first letter starts.
#   4. TYPED_BY_US: a wrong table that we typed by hand. No OCR program and no model made it.
#
# Standard library only.
import math
import re

# ---------- 1. the table ----------

COLUMNS = ["SIZE", "DAY 8", "DAY 15", "DAY 22", "MAX KG"]
TRUTH = [["SMALL", "2.00", "4.00", "6.00", "5"],
         ["MEDIUM", "3.50", "7.00", "10.50", "15"],
         ["LARGE", "5.00", "10.00", "15.00", "30"],
         ["COLD", "8.00", "", "", "10"]]                      # a cold locker is emptied on day 8: no later fee

# The same table as printed: the first column starts at the left, the others end at the right.
PRINTED = ["SIZE    DAY 8  DAY 15  DAY 22  MAX KG",
           "SMALL    2.00    4.00    6.00       5",
           "MEDIUM   3.50    7.00   10.50      15",
           "LARGE    5.00   10.00   15.00      30",
           "COLD     8.00                      10"]

# 4. Typed by us. One mistake, of a kind to look for: a fee in a cell that is empty on the page.
TYPED_BY_US = [["SMALL", "2.00", "4.00", "6.00", "5"],
               ["MEDIUM", "3.50", "7.00", "10.50", "15"],
               ["LARGE", "5.00", "10.00", "15.00", "30"],
               ["COLD", "8.00", "16.00", "", "10"]]

# ---------- 2. the toy scan ----------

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
A .###. #...# #...# ##### #...# #...# #...#
B ####. #...# #...# ####. #...# #...# ####.
C .###. #...# #.... #.... #.... #...# .###.
D ####. #...# #...# #...# #...# #...# ####.
E ##### #.... #.... ####. #.... #.... #####
F ##### #.... #.... ####. #.... #.... #....
G .###. #...# #.... #.### #...# #...# .###.
H #...# #...# #...# ##### #...# #...# #...#
I .###. ..#.. ..#.. ..#.. ..#.. ..#.. .###.
J ..### ...#. ...#. ...#. ...#. #..#. .##..
K #...# #..#. #.#.. ##... #.#.. #..#. #...#
L #.... #.... #.... #.... #.... #.... #####
M #...# ##.## #.#.# #.#.# #...# #...# #...#
N #...# #...# ##..# #.#.# #..## #...# #...#
O .###. #...# #...# #...# #...# #...# .###.
P ####. #...# #...# ####. #.... #.... #....
R ####. #...# #...# ####. #.#.. #..#. #...#
S .#### #.... #.... .###. ....# ....# ####.
T ##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..
U #...# #...# #...# #...# #...# #...# .###.
V #...# #...# #...# #...# #...# .#.#. ..#..
X #...# #...# .#.#. ..#.. .#.#. #...# #...#
Y #...# #...# #...# .#.#. ..#.. ..#.. ..#..
Z ##### ....# ...#. ..#.. .#... #.... #####
"""
GLYPHS = {" ": ["....."] * 7}
for _line in _GLYPHS.strip().split("\n"):
    _ch, *_rows = _line.split()
    GLYPHS[_ch] = _rows

BOX_W, BOX_H = 6, 8                   # one letter: 5x7 pixels and one pixel of space, at sharpness 1


def _randoms(seed):
    """A small random generator (Park and Miller), so that the page and the scripts draw the same speckle."""
    x = seed * 7919 % 2147483647 or 1
    while True:
        x = x * 48271 % 2147483647
        yield x / 2147483647


def slope(x, tilt):
    """How many pixels lower column x sits when the page is turned by `tilt` degrees."""
    return math.floor(x * math.tan(math.radians(tilt)) + 0.5)


def scan(lines=PRINTED, sharpness=2, speckle=0.0, tilt=0.0, seed=1):
    """A picture of the lines: a list of rows, each a list of 0 (paper) and 1 (ink).

    sharpness  how many pixels wide each dot of the font is. Twice as sharp is four times the pixels.
    speckle    the share of pixels that flip from ink to paper or back.
    tilt       degrees. The right side of the page sits lower."""
    cols = max(len(line) for line in lines)
    width = cols * BOX_W * sharpness
    height = len(lines) * BOX_H * sharpness
    extra = slope(width - 1, tilt) if tilt > 0 else 0
    picture = [[0] * width for _ in range(height + extra)]
    for r, line in enumerate(lines):
        for c, ch in enumerate(line):
            for gy, row in enumerate(GLYPHS[ch]):
                for gx, dot in enumerate(row):
                    if dot == "#":
                        for y in range(sharpness):
                            for x in range(sharpness):
                                px = (c * BOX_W + gx) * sharpness + x
                                picture[(r * BOX_H + gy) * sharpness + y + slope(px, tilt)][px] = 1
    if speckle:
        rnd = _randoms(seed)
        for row in picture:
            for x in range(width):
                if next(rnd) < speckle:
                    row[x] = 1 - row[x]
    return picture


def show(picture, rows=None):
    """Print a picture, one character for each pixel."""
    for row in picture[:rows]:
        print("".join("#" if p else "." for p in row))


def enlarge(picture, times):
    """The same picture with every pixel drawn as a block of times x times. It adds size, not detail."""
    return [[p for p in row for _ in range(times)] for row in picture for _ in range(times)]


# ---------- 3. the toy OCR ----------

def as_number(rows):
    """A small picture as one whole number: each pixel is one bit. Two pictures differ in
    (a ^ b).bit_count() pixels."""
    return int("".join(str(p) for row in rows for p in row), 2)


def known_letters(sharpness=2):
    """What the OCR knows: each character and its clean picture, as a number."""
    return {ch: as_number(scan([ch], sharpness)) for ch in GLYPHS}


def box(picture, line, column, sharpness=2):
    """The pixels where one letter should be, as a number."""
    top, left = line * BOX_H * sharpness, column * BOX_W * sharpness
    return as_number([row[left:left + BOX_W * sharpness] for row in picture[top:top + BOX_H * sharpness]])


def closest(pixels, known):
    """(letter, margin). The letter whose picture differs in the fewest pixels, and how many more pixels the
    second-best letter differs in. A small margin means a close call."""
    ranked = sorted(((pixels ^ picture).bit_count(), ch) for ch, picture in known.items())
    return ranked[0][1], ranked[1][0] - ranked[0][0]


def read_lines(picture, sharpness=2):
    """Read every letter. Returns the lines of text, and for each letter its margin."""
    known = known_letters(sharpness)
    lines, margins = [], []
    for r in range(len(PRINTED)):
        got = [closest(box(picture, r, c, sharpness), known) for c in range(len(picture[0]) // (BOX_W * sharpness))]
        lines.append("".join(ch for ch, _ in got))
        margins.append([m for _, m in got])
    return lines, margins


def words(line):
    """The pieces of a line that stand apart by two blanks or more, as (start, end, text)."""
    return [(m.start(), m.end(), m.group()) for m in re.finditer(r"\S+(?: \S+)*", line)]


# Where each column of the printed header starts and ends, in letters.
SPANS = [(start, end) for start, end, _ in words(PRINTED[0])]


def by_spaces(lines):
    """The first word goes in the first column, the second in the second, and so on."""
    table = []
    for line in lines[1:]:
        row = [text for _, _, text in words(line)][:len(SPANS)]
        table.append(row + [""] * (len(SPANS) - len(row)))
    return table


def column_of(start, end):
    """The number of the column whose header the word overlaps, or stands closest to."""
    gaps = [max(s - end, start - e, 0) for s, e in SPANS]
    return gaps.index(min(gaps))


def by_position(lines):
    """Each word goes under the header it overlaps or stands closest to."""
    table = []
    for line in lines[1:]:
        row = [""] * len(SPANS)
        for start, end, text in words(line):
            i = column_of(start, end)
            row[i] = (row[i] + " " + text).strip()
        table.append(row)
    return table


# ---------- scoring ----------

def letters_right(lines, printed=PRINTED):
    """The share of printed letters (blanks left out) that were read as themselves."""
    pairs = [(a, b) for want, got in zip(printed, lines) for a, b in zip(want, got) if a != " "]
    return sum(a == b for a, b in pairs) / len(pairs)


def wrong_cells(table, truth=TRUTH):
    """Every cell that is not exactly right, as (row name, column name, wanted, got)."""
    return [(want[0], COLUMNS[i], want[i], got[i])
            for want, got in zip(truth, table) for i in range(len(COLUMNS)) if got[i] != want[i]]


def cells_right(table, truth=TRUTH):
    return 1 - len(wrong_cells(table, truth)) / (len(truth) * len(COLUMNS))


# ---------- straightening ----------

def straighten(picture, tilt):
    """Move every column of pixels back up by what a tilt of that many degrees moved it down."""
    height, width = len(picture), len(picture[0])
    out = [[0] * width for _ in range(height)]
    for x in range(width):
        drop = slope(x, tilt)
        for y in range(height):
            if 0 <= y + drop < height:
                out[y][x] = picture[y + drop][x]
    return out


def rows_sharpness(picture):
    """High when some pixel rows are full of ink and others are empty, as in a straight page of text."""
    ink = [sum(row) for row in picture]
    mean = sum(ink) / len(ink)
    return sum((v - mean) ** 2 for v in ink) / len(ink)


def find_tilt(picture, tries=tuple(i / 4 for i in range(0, 13))):
    """The tilt, from 0 to 3 degrees in quarters, whose removal gives the sharpest rows."""
    return max(tries, key=lambda t: rows_sharpness(straighten(picture, t)))
