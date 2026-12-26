---
id: 9-rag/tables-scans-and-ocr
title: Getting data in 2: tables, scans, OCR and vision models
build: A tiny OCR that really reads pixels. Scan a table, read its letters, put each value back under its header, score the cells, and find out which mistakes code can catch.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["python-comprehensions"]
widget: tables-scans-and-ocr
sources:
  - Tesseract, Improving the quality of the output | https://tesseract-ocr.github.io/tessdoc/ImproveQuality.html | opened 2026-12-26
  - Li et al., PureDocBench | https://arxiv.org/abs/2605.07492 | v2, 2026-09-27
  - Zhong et al., Image-based table recognition (PubTabNet and TEDS) | https://arxiv.org/abs/1911.10683 | 2019
  - Docling Technical Report | https://arxiv.org/abs/2408.09869 | 2024
  - pypdf, Extract text from a PDF | https://pypdf.readthedocs.io/en/stable/user/extract-text.html | opened 2026-12-26
  - Anthropic, PDF support | https://platform.claude.com/docs/en/build-with-claude/pdf-support | opened 2026-12-26
---

A scan has no text to extract. It is a picture, and something has to look at the pixels and say "that is a 3". If the picture shows a table, reading the letters is only half the job: each value must also land in the right row and column. You build both halves in miniature, then score them by the only number that matters to the person who asks: how many cells are right.

### What runs on this page

- **A table we made**, late fees of the invented company Brindle Lockers, drawn with a pixel font. Our code adds dirt and tilt. No scanner was used.
- **A toy OCR that is real.** It reads those pixels, and its mistakes are its own: nobody typed them. It is far simpler than a real program. It knows the font, and it is told where the first letter starts.
- **One table typed by us**, with a mistake we chose, to test a check. It is marked wherever it appears.
- **We ran no vision model and no real OCR program.** An optional cell sends the picture to Claude with your own key. We never ran it with one.

## Predict

The table has an empty stretch. A cold locker is emptied on day 8, so it has no later fees:

```
SIZE    DAY 8  DAY 15  DAY 22  MAX KG
LARGE    5.00   10.00   15.00      30
COLD     8.00                      10
```

<predict-q id="p-blank" kind="choice">

An OCR program reads every letter correctly and returns the words of each line: `COLD 8.00 10`. Your code gives the first word to the first column, the second to the second, and so on. What does your system now say about a cold locker?

- <span data-correct>The fee on day 15 is 10</span>
- The fee on day 15 is unknown
- The row is rejected, because values are missing

<div slot="reveal">

**The fee on day 15 is 10.** The 10 is the weight limit in kilograms. It slid left into the first free column. No letter is wrong, nothing is rejected, and 10 looks like a reasonable fee.

The empty cells carried information, and splitting at blanks threw it away.

</div>
</predict-q>

## Play

The box scans the table again on every change and reads it with the toy OCR. Wrong cells are marked. Three things to try:

1. It starts with a poor scan. Compare the share of **letters** right with the share of **cells** right. Find a wrong cell that looks perfectly normal.
2. Raise **sharpness** to 2 and leave the dirt as it is.
3. Set the dirt to 0 and the **tilt** to 1 degree. Then press **straighten first**.

<scan-lab id="lab"></scan-lab>

The player follows one row of your scan from pixels to cells.

<flow-player flow="scan-to-cells" input-from="#lab" title="From pixels to cells"></flow-player>

## The idea

Reading a scanned table takes three separate steps, and each fails in its own way.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 230" role="img" aria-label="Three steps: which letter is it, which cell is it in, does the value make sense. The second one is forgotten most.">
  <text x="12" y="32" font-size="20">1 which letter?</text>
  <text x="34" y="56" font-size="15" class="soft">3 or 0, D or O</text>
  <text x="12" y="98" font-size="20">2 which cell?</text>
  <path class="ink hl" d="M10 106 Q70 112 140 105"/>
  <text x="34" y="128" font-size="15" class="soft">blanks, merged cells, two headers</text>
  <text x="12" y="170" font-size="20">3 can it be true?</text>
  <text x="34" y="194" font-size="15" class="soft">a check in code, or a person</text>
</svg>
</figure>

| Step | A typical mistake | Does it look wrong? |
|---|---|---|
| **Recognise** the letters ([[OCR|ocr]]) | `3.50` becomes `3 5O` | Often |
| **Place** each value in a cell | The weight limit becomes a fee | No |
| **Check** the result | Nobody compares it with the page | You hear it from a customer |

A classic OCR program does the first step and returns text with positions. A table model does the second. A [[vision model|multimodal-model]], a language model that also takes pictures, does both at once and writes the table as its answer.

How good is "98% of letters right"? That sounds fine for a page of prose, where a reader repairs a wrong letter without noticing. A cell has no such reader. It is right only if every letter in it is.

<predict-q id="p-98" kind="number" answer="19" accept="19" tolerance="1">

An OCR program gets 98% of letters right, and its mistakes fall at random. A table has 200 cells of 5 letters each. A cell is right with probability 0.98 × 0.98 × 0.98 × 0.98 × 0.98 = 0.904. About how many of the 200 cells are wrong?

<div slot="reveal">

**About 19.** 200 × (1 − 0.904) = 19.2. Two wrong letters in a hundred became one wrong cell in ten. You know the shape of this from chained services: five calls with 98% availability each give 90% together.

</div>
</predict-q>

So report **[[cell accuracy|cell-accuracy]]**: the share of cells that match the page exactly, empty ones included.

## Code along

Four steps. Replace each `____` and press **Run**.

### Step 1: which letter is this?

The oldest idea in OCR is to compare the picture of a letter with a picture of every known letter and take the closest. We store a small picture as one whole number, one bit for each pixel. Then `a ^ b` marks the pixels that differ, and `.bit_count()` counts them.

<py-cell id="s1-letter" title="Step 1 · the closest known letter" uses="scan_table">
<script type="text/x-python" data-part="starter">
def read_letter(pixels, known):
    best, fewest = None, 10**9
    for letter, picture in known.items():
        different = ____                 # in how many pixels do they differ?
        if ____:
            best, fewest = letter, different
    return best, fewest

known = known_letters(sharpness=1)       # 36 characters, blank included
picture = scan(sharpness=1, speckle=0.08)     # 8% of the pixels are flipped
show([row[:30] for row in picture[24:32]])    # the first word of the LARGE row
for column in range(5):
    letter, off = read_letter(box(picture, 3, column, sharpness=1), known)
    print(f"letter {column + 1}: read as {letter!r}, {off} of 48 pixels differ")
</script>
<script type="text/x-python" data-part="solution">
def read_letter(pixels, known):
    best, fewest = None, 10**9
    for letter, picture in known.items():
        different = (pixels ^ picture).bit_count()      # in how many pixels do they differ?
        if different < fewest:
            best, fewest = letter, different
    return best, fewest

known = known_letters(sharpness=1)       # 36 characters, blank included
picture = scan(sharpness=1, speckle=0.08)     # 8% of the pixels are flipped
show([row[:30] for row in picture[24:32]])    # the first word of the LARGE row
for column in range(5):
    letter, off = read_letter(box(picture, 3, column, sharpness=1), known)
    print(f"letter {column + 1}: read as {letter!r}, {off} of 48 pixels differ")
</script>
<script type="text/x-python" data-part="check">
_k = {"x": 0b1111, "y": 0b0011, "z": 0b0000}
_r = read_letter(0b0111, {"y": 0b0000, "x": 0b1111})
assert _r[0] == "x", f"0b0111 differs from 0b1111 in one pixel and from 0b0000 in three, so the closest is 'x'. Yours chose {_r[0]!r}. Keep a letter when `different` is SMALLER than `fewest`."
assert _r[1] == 1, f"0b0111 and 0b1111 differ in 1 pixel. Yours says {_r[1]}. Count the bits of the difference: (pixels ^ picture).bit_count()."
assert read_letter(0b0011, _k) == ("y", 0), f"The same picture differs in 0 pixels. Yours gave {read_letter(0b0011, _k)}."
assert read_letter(0b1000, {"p": 0b0111, "q": 0b1011})[0] == "q", "Subtracting the numbers does not count pixels. Use ^ and bit_count()."
</script>
<div data-hint><code>^</code> gives a number whose 1-bits are the pixels that differ. <code>.bit_count()</code> counts them.</div>
<div data-hint><code>(pixels ^ picture).bit_count()</code> and <code>different &lt; fewest</code></div>
</py-cell>

`LARGE` came out as `LPRGE`. In this font A and P differ in only 5 pixels of 48, and the dirt fell on the wrong ones. The OCR did not say "unsure". It gave the closest letter, as it always does.

### Step 2: which column is this value in?

`words` cuts a line at every gap of two blanks or more and keeps where each word starts and ends. `SPANS` holds the same for the headers: `DAY 15` covers places 15 to 21. A value belongs to the header it overlaps, or else to the nearest one.

<py-cell id="s2-column" title="Step 2 · by position, not by count" uses="scan_table">
<script type="text/x-python" data-part="starter">
def column_of(start, end):
    """The number of the column that a word from `start` to `end` belongs to."""
    gaps = []
    for head_start, head_end in SPANS:
        # Blanks between the word and the header. 0 when they overlap
        gaps.append(max(head_start - end, ____, 0))
    return ____                          # the position of the smallest gap

lines, margins = read_lines(scan())      # a clean scan
print("headers:", SPANS)
for start, end, text in words(lines[4]):
    print(f"{text:5} at {start}-{end} -> {COLUMNS[column_of(start, end)]}")
print(by_position(lines)[3])             # by_position calls your column_of
</script>
<script type="text/x-python" data-part="solution">
def column_of(start, end):
    """The number of the column that a word from `start` to `end` belongs to."""
    gaps = []
    for head_start, head_end in SPANS:
        # Blanks between the word and the header. 0 when they overlap
        gaps.append(max(head_start - end, start - head_end, 0))
    return gaps.index(min(gaps))         # the position of the smallest gap

lines, margins = read_lines(scan())      # a clean scan
print("headers:", SPANS)
for start, end, text in words(lines[4]):
    print(f"{text:5} at {start}-{end} -> {COLUMNS[column_of(start, end)]}")
print(by_position(lines)[3])             # by_position calls your column_of
</script>
<script type="text/x-python" data-part="check">
_c = column_of(35, 37)
assert isinstance(_c, int), f"Return the number of the column, such as 4. Yours returned {_c!r}. gaps.index(min(gaps)) finds it."
assert _c == 4, f"The weight limit of COLD sits at 35 to 37, under MAX KG, which is column 4. Yours says {_c}. A word to the RIGHT of a header is start - head_end blanks away from it."
assert column_of(0, 5) == 0, f"LARGE sits at 0 to 5, under SIZE, column 0. Yours says {column_of(0, 5)}."
assert column_of(39, 41) == 4, f"A word at 39 to 41 is right of every header, and MAX KG is nearest. Yours says {column_of(39, 41)}."
assert by_position(read_lines(scan())[0]) == TRUTH, "On a clean scan the whole table should come out exactly right."
</script>
<div data-hint>When the word starts after the header ends, the blanks between them are <code>start - head_end</code>.</div>
<div data-hint><code>gaps.index(min(gaps))</code></div>
</py-cell>

### Step 3: score the cells

Write the score, then run it on the same page with more and more dirt. An empty cell counts too: reading something where nothing is printed is a mistake.

<py-cell id="s3-score" title="Step 3 · letters against cells" uses="scan_table" needs="s2-column">
<script type="text/x-python" data-part="starter">
def wrong_cells(table, truth=TRUTH):
    wrong = []
    for want, got in zip(truth, table):
        for i, name in enumerate(COLUMNS):
            if ____:
                wrong.append((want[0], name, want[i], got[i]))      # row, column, printed, read
    return wrong

def cells_right(table):
    return ____                          # the share of the 20 cells that are right

print("dirt   letters  cells")
for speckle in (0, 0.03, 0.05, 0.08):
    lines, _ = read_lines(scan(sharpness=1, speckle=speckle), sharpness=1)
    print(f"{speckle:4.0%} {letters_right(lines):8.1%} {cells_right(by_position(lines)):7.0%}")

for row, column, want, got in wrong_cells(by_position(lines)):
    print(f"{row:7} {column:7} printed {want!r:9} read {got!r}")
</script>
<script type="text/x-python" data-part="solution">
def wrong_cells(table, truth=TRUTH):
    wrong = []
    for want, got in zip(truth, table):
        for i, name in enumerate(COLUMNS):
            if got[i] != want[i]:
                wrong.append((want[0], name, want[i], got[i]))      # row, column, printed, read
    return wrong

def cells_right(table):
    return 1 - len(wrong_cells(table)) / 20      # the share of the 20 cells that are right

print("dirt   letters  cells")
for speckle in (0, 0.03, 0.05, 0.08):
    lines, _ = read_lines(scan(sharpness=1, speckle=speckle), sharpness=1)
    print(f"{speckle:4.0%} {letters_right(lines):8.1%} {cells_right(by_position(lines)):7.0%}")

for row, column, want, got in wrong_cells(by_position(lines)):
    print(f"{row:7} {column:7} printed {want!r:9} read {got!r}")
</script>
<script type="text/x-python" data-part="check">
assert wrong_cells(TRUTH) == [], "The correct table has no wrong cells. The test should be true when the two cells DIFFER: got[i] != want[i]."
_w = wrong_cells(TYPED_BY_US)
assert _w == [("COLD", "DAY 15", "", "16.00")], f"In this test table one empty cell was filled with 16.00. That is a wrong cell. Yours found {_w}. Do not skip empty cells."
assert abs(cells_right(TYPED_BY_US) - 0.95) < 1e-9, f"One wrong cell of 20 is 0.95 right. Yours gives {cells_right(TYPED_BY_US)}. Use 1 - len(wrong_cells(table)) / 20."
</script>
<div data-hint>A cell is wrong when <code>got[i] != want[i]</code>. This covers empty cells as well.</div>
<div data-hint><code>1 - len(wrong_cells(table)) / 20</code></div>
</py-cell>

At 8% dirt, 92.5% of the letters are right and only 75% of the cells. Look at the five wrong ones. `3 5O` and `MEDIOM` are visibly broken. `13.00` is not. The page says 10.00.

### Step 4: what can code catch?

In production nobody hands you the truth. You can still ask whether a value has the right form: a size is one of four known names, a fee is digits, a dot and two digits, or empty.

<py-cell id="s4-check" title="Step 4 · flag what cannot be right" uses="scan_table" needs="s2-column,s3-score">
<script type="text/x-python" data-part="starter">
import re

SIZES = ["SMALL", "MEDIUM", "LARGE", "COLD"]

def suspicious(table):
    found = []
    for r, row in enumerate(table):
        if row[0] not in SIZES:
            found.append((r, 0))
        for i in (1, 2, 3):                                # the three fee columns
            if row[i] and not re.fullmatch(____, row[i]):
                found.append((r, i))
        if not row[4].isdigit():
            found.append((r, 4))
    return found

lines, _ = read_lines(scan(sharpness=1, speckle=0.08), sharpness=1)
for name, table in [("our OCR", by_position(lines)), ("typed by us", TYPED_BY_US)]:
    flagged = [table[r][i] for r, i in suspicious(table)]
    missed = [w for w in wrong_cells(table) if w[3] not in flagged]
    print(f"{name}: {len(wrong_cells(table))} wrong, flagged {flagged}, missed {missed}")
</script>
<script type="text/x-python" data-part="solution">
import re

SIZES = ["SMALL", "MEDIUM", "LARGE", "COLD"]

def suspicious(table):
    found = []
    for r, row in enumerate(table):
        if row[0] not in SIZES:
            found.append((r, 0))
        for i in (1, 2, 3):                                # the three fee columns
            if row[i] and not re.fullmatch(r"\d+\.\d\d", row[i]):
                found.append((r, i))
        if not row[4].isdigit():
            found.append((r, 4))
    return found

lines, _ = read_lines(scan(sharpness=1, speckle=0.08), sharpness=1)
for name, table in [("our OCR", by_position(lines)), ("typed by us", TYPED_BY_US)]:
    flagged = [table[r][i] for r, i in suspicious(table)]
    missed = [w for w in wrong_cells(table) if w[3] not in flagged]
    print(f"{name}: {len(wrong_cells(table))} wrong, flagged {flagged}, missed {missed}")
</script>
<script type="text/x-python" data-part="check">
assert suspicious(TRUTH) == [], f"The correct table should raise no flag, and yours flagged {suspicious(TRUTH)}. 10.00 has two digits before the dot: use \\d+ there."
def _one(value):
    return (0, 1) in suspicious([["SMALL", value, "4.00", "6.00", "5"]])
assert _one("2x00"), "'2x00' passed. In a pattern a plain dot means ANY character. Write \\. for a real dot."
assert _one("3 5O") and _one("2.0"), "'3 5O' and '2.0' are not fees with two decimals. The pattern is \\d+\\.\\d\\d."
assert not _one("13.00"), "13.00 has the right form, so this check cannot flag it."
</script>
<div data-hint>One or more digits is <code>\d+</code>. A real dot is <code>\.</code></div>
<div data-hint><code>r"\d+\.\d\d"</code></div>
</py-cell>

The check caught 4 of the 5 mistakes of the OCR. It missed `13.00`, and it missed the only mistake in the table typed by us: a fee of 16.00 in a cell that is empty on the page. A check on form finds broken values. It cannot find wrong ones that are well formed.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="Broken values such as 3 5O are the easy mistakes, code catches them. Well-formed wrong values such as 13.00 for 10.00 are the expensive ones.">
  <text x="14" y="36" font-size="22">3 5O</text>
  <path class="ink" d="M80 30 L122 30 M113 24 L124 30 L113 36"/>
  <text x="136" y="36" font-size="18">broken. code catches it</text>
  <text x="14" y="86" font-size="22">13.00</text>
  <path class="ink" d="M80 80 L122 80 M113 74 L124 80 L113 86"/>
  <text x="136" y="86" font-size="18">well formed and wrong. it gets through</text>
  <path class="ink hl" d="M134 95 Q290 103 448 94"/>
  <text x="14" y="130" font-size="15" class="soft">the page said 10.00</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: make the scan bigger.** The poor scan gave 5 wrong cells. A colleague enlarges the picture to twice its size before OCR, "for more resolution".

<predict-q id="b1-p" kind="number" answer="5">

How many of the 20 cells are wrong after enlarging?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · bigger, or sharper?" uses="scan_table">
<script type="text/x-python" data-part="starter">
poor = scan(sharpness=1, speckle=0.08)

def report(name, picture, sharpness):
    lines, _ = read_lines(picture, sharpness)
    wrong = wrong_cells(by_position(lines))
    print(f"{name:26} {len(picture[0])} x {len(picture)} pixels, {len(wrong)} wrong cells")

report("the poor scan", poor, 1)
report("the same, enlarged twice", enlarge(poor, 2), 2)
report("scanned again, twice sharp", scan(sharpness=2, speckle=0.08), 2)
</script>
</py-cell>

<div slot="why">

**Still 5, the same five.** Enlarging copies every pixel four times, dirt included. It adds size and no information.

Scanning the paper again at twice the sharpness gives the same number of pixels and 0 wrong cells, with the same share of dirt. Now each part of a letter was seen four times, so a few flipped pixels are outvoted.

<figure class="hand-note">
<svg viewBox="0 0 460 120" role="img" aria-label="Enlarging copies the dirt, still 5 wrong cells. Scanning again looks again, 0 wrong cells.">
  <text x="14" y="36" font-size="20">enlarge = copy the dirt too</text>
  <text x="300" y="36" font-size="18" class="soft">5 wrong</text>
  <text x="14" y="86" font-size="20">scan again = look again</text>
  <text x="300" y="86" font-size="18">0 wrong</text>
  <path class="ink hl" d="M298 95 Q330 101 366 94"/>
</svg>
</figure>

Real programs differ from our toy here. Tesseract's documentation says it "works best on images which have a DPI of at least 300 dpi", so "it may be beneficial to resize images". That can help a program use what is there. It cannot bring back what the scanner never recorded. Ask for a better scan first.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a page that is not straight.** No dirt at all, sharpness 2, but the paper lay in the scanner at an angle of 1 degree.

<predict-q id="b2-p" kind="choice">

What share of the letters does the toy OCR read correctly?

- About 95%
- About 70%
- <span data-correct>About 30%</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · one degree" uses="scan_table">
<script type="text/x-python" data-part="starter">
tilted = scan(tilt=1.0)
lines, _ = read_lines(tilted)
print("\n".join(lines))
print(f"letters right: {letters_right(lines):.0%}")

# Try 13 angles. A straight page has pixel rows full of ink and empty rows between them.
angle = find_tilt(tilted)
fixed, _ = read_lines(straighten(tilted, angle))
print(f"\nfound a tilt of {angle} degrees")
print(f"letters right: {letters_right(fixed):.0%}, wrong cells: {len(wrong_cells(by_position(fixed)))}")
</script>
</py-cell>

<div slot="why">

**About 30%.** One degree over 444 pixels moves the right edge down by 8, and a line of text is 16 high. By the end of the line, each box holds the bottom of one letter and the blank below it. The left side still reads well, so a glance at the first column shows nothing wrong. In our run exactly 27% of the letters were right. The code then tried 13 angles and found 1 degree, and after turning the page back it read 100% of the letters, with 0 wrong cells.

The repair is called [[deskewing|deskew]]: find the angle, turn the page back, then read. Tesseract's documentation warns of the same effect: line segmentation "reduces significantly if a page is too skewed". Clean the picture before you change the OCR program.

</div>
</break-it>

## In real models

What we expect to last:

- **Letters and cells are two problems.** Tesseract's documentation says it "has a problem to recognize text/data from tables" without extra work on the layout.
- **An empty cell is a value.** Every method must be able to say "nothing is printed here".
- **A picture is read, not copied.** Any reader of pixels can be wrong with full confidence. If the file has real text, use it: see [the lesson before](#/l/9-rag/parsing-pdfs).
- **Score cells, on your own documents.**

Three ways to read a scanned table:

| | OCR and your own rules | OCR and a table model | A vision model |
|---|---|---|---|
| You get | Words with positions | Rows, columns, headers | An answer in the form you ask for |
| Good for | One known form | Many layouts | Many layouts, merged cells, odd pages |
| Typical mistake | A wrong letter, a shifted value | A wrongly cut row | A fluent value that is not on the page |
| Confidence per word | Usually given | For the words | Not something to rely on. Check against the page |

The column on vision models rests on one company's report below and on the benchmark in the box. We ran none.

<right-now checked="2026-12-26">

**One benchmark that compares them.** PureDocBench (version 2, 27 September 2026) shows 58 models the same 1,475 pages in three states: clean, damaged by software, and really photographed or scanned again. Its overall score, out of 100, mixes text, formulas and tables. <claim-tag kind="documented"></claim-tag>

| Kind of system | Points lost, damaged by software | Points lost, real photos and rescans |
|---|---|---|
| Specialist pipelines, step by step | 5.17 | 14.23 |
| Specialist models, page to text in one step | 4.14 | 12.99 |
| General vision models | 1.84 | 9.30 |

General vision models lost the least, and also had the highest mean table score, 70.07 across the three states. The best system of all averages 79.69. So this is not solved, and dirt costs everyone. It is one paper, by the authors of the benchmark. Your documents are not in it.

**What a page costs at Anthropic.** Its PDF page says each page is sent as a picture and as extracted text, "at most 1,568 visual tokens" for the picture, and advises to "rotate pages to proper upright orientation".

Sources: [PureDocBench](https://arxiv.org/abs/2605.07492) · [Anthropic: PDF support](https://platform.claude.com/docs/en/build-with-claude/pdf-support)

</right-now>

### Text, picture or both?

Decide what you would send before you open the card.

<wild-card id="alan-ocr-text-plus-image" ask></wild-card>

**What to do with this as an engineer**

1. Type 20 real tables by hand, empty cells included. That is your test set, and it is a day well spent.
2. Score cells for each method on that set. Read every wrong cell and note which step failed.
3. Fix the picture first: a sharper scan, a straight page.
4. Check form in code, then totals if the table has any.
5. Send doubtful cells to a person, next to a crop of the page.

## Go deeper

### Exercise: when to ask a person

The OCR can say how close its choice was. The **margin** is the number of pixels by which the second-best letter was worse. A margin of 0 means a coin toss. `margins[line][place]` holds it for every letter. A cell is as doubtful as its most doubtful letter.

<py-cell id="d1-review" title="Exercise · a queue for a person" uses="scan_table">
<script type="text/x-python" data-part="starter">
def to_review(lines, margins, limit):
    """The cells, as (row name, column name), that hold a letter with a margin under `limit`."""
    queue = set()
    for r in range(1, len(lines)):
        for start, end, text in words(lines[r]):
            doubt = ____                       # the smallest margin among this word's letters
            if ____:
                queue.add((TRUTH[r - 1][0], COLUMNS[column_of(start, end)]))
    return queue

for limit in (1, 2, 3):
    asked = caught = wrong = 0
    for seed in range(1, 21):                  # 20 scans of the same page, different dirt
        lines, margins = read_lines(scan(sharpness=1, speckle=0.08, seed=seed), sharpness=1)
        queue = to_review(lines, margins, limit)
        bad = {w[:2] for w in wrong_cells(by_position(lines))}
        asked, caught, wrong = asked + len(queue), caught + len(queue & bad), wrong + len(bad)
    print(f"limit {limit}: a person looks at {asked} of 360 filled cells and sees {caught} of {wrong} mistakes")
</script>
<script type="text/x-python" data-part="solution">
def to_review(lines, margins, limit):
    """The cells, as (row name, column name), that hold a letter with a margin under `limit`."""
    queue = set()
    for r in range(1, len(lines)):
        for start, end, text in words(lines[r]):
            doubt = min(margins[r][start:end])      # the smallest margin among this word's letters
            if doubt < limit:
                queue.add((TRUTH[r - 1][0], COLUMNS[column_of(start, end)]))
    return queue

for limit in (1, 2, 3):
    asked = caught = wrong = 0
    for seed in range(1, 21):                  # 20 scans of the same page, different dirt
        lines, margins = read_lines(scan(sharpness=1, speckle=0.08, seed=seed), sharpness=1)
        queue = to_review(lines, margins, limit)
        bad = {w[:2] for w in wrong_cells(by_position(lines))}
        asked, caught, wrong = asked + len(queue), caught + len(queue & bad), wrong + len(bad)
    print(f"limit {limit}: a person looks at {asked} of 360 filled cells and sees {caught} of {wrong} mistakes")
</script>
<script type="text/x-python" data-part="check">
_l = ["", "AB    CD"]
_m = [[], [9, 1, 0, 0, 0, 0, 5, 5]]
_q = to_review(_l, _m, 2)
assert ("SMALL", "SIZE") in _q, f"The word AB has margins 9 and 1. Its weakest letter decides, so with limit 2 it needs a look. Yours gave {_q}. Use min, not max or the average."
assert _q == {("SMALL", "SIZE")}, f"CD has margins 5 and 5, so it needs no look. Yours gave {_q}. Look only at this word's letters: margins[r][start:end]."
assert to_review(_l, _m, 1) == set(), "A margin of 1 is not under the limit 1. Use <, not <=."
</script>
<div data-hint>The word's margins are <code>margins[r][start:end]</code>.</div>
<div data-hint><code>min(margins[r][start:end])</code> and <code>doubt &lt; limit</code></div>
</py-cell>

The numbers are a bargain with two sides. With limit 1 a person looks at 43 cells and sees 13 of the 42 mistakes. With limit 2 it is 181 cells, half of the table, for 38 of 42. With limit 3 all 42 are seen, and 271 of 360 cells are checked by hand.

It is the threshold of an alert: quiet and blind, or safe and exhausting. If the only setting you can accept sends most cells to a person, the scan is the problem, not the limit. And a margin cannot flag a word that was never seen. A dropped row has no letters to doubt. Count the rows.

### Exercise: make a row searchable

A table row in an index is a poor chunk. "COLD 8.00 10" matches no question, and a model that reads it alone cannot know what 10 means. Write each row as text that carries its headers, and say when a cell is empty.

<py-cell id="d2-describe" title="Exercise · a row that explains itself" uses="scan_table">
<script type="text/x-python" data-part="starter">
def describe(title, columns, row):
    parts = [f"{name} {____}" for name, value in zip(columns[1:], row[1:])]
    return f"{title}, {row[0]}: " + "; ".join(parts) + "."

for row in TRUTH:
    print(describe("Late fees in euros", COLUMNS, row))
</script>
<script type="text/x-python" data-part="solution">
def describe(title, columns, row):
    parts = [f"{name} {value or 'none'}" for name, value in zip(columns[1:], row[1:])]
    return f"{title}, {row[0]}: " + "; ".join(parts) + "."

for row in TRUTH:
    print(describe("Late fees in euros", COLUMNS, row))
</script>
<script type="text/x-python" data-part="check">
_d = describe("Fees", COLUMNS, TRUTH[3])
assert "DAY 8 8.00" in _d and "MAX KG 10" in _d, f"Each value should follow its header, such as 'DAY 8 8.00'. Yours is {_d!r}."
assert "DAY 15 ;" not in _d, "An empty cell left a hole: 'DAY 15 ;'. Say it in words: value or 'none'."
assert "DAY 15 none" in _d, f"An empty cell should read 'none', so that nobody has to guess. Yours is {_d!r}."
</script>
<div data-hint>An empty string counts as false in Python.</div>
<div data-hint><code>value or 'none'</code></div>
</py-cell>

Keep the original table as well, and link the row to its page. The text is for finding, the table for answering. For questions that add or compare many rows, load the cells into a database and use [text to SQL](#/l/8-building/project-text-to-sql). [Chunking](#/l/9-rag/chunking) shows what happens when a cut separates a table from its header.

### The same picture for a vision model (optional, needs a key)

This cell sends the poor scan to Claude and scores the answer with your functions, so you can compare it with the toy's 5 wrong cells. It is the same picture, enlarged four times so that the letters are not tiny. **We never ran it with a key**, so this page claims no result.

**What it costs.** One request to `claude-haiku-5-5`. By Anthropic's patch rule, one token for 28 × 28 pixels, the picture is about 360 tokens. With the question and at most 1,024 output tokens, at $0.10 and $0.50 per million, that is under $0.001. Use a personal key with a spending limit.

<api-key provider="anthropic"></api-key>

<py-cell id="d3-vision" title="One real request with the poor scan" uses="doc_inputs,scan_table" llm="anthropic">
<script type="text/x-python" data-part="starter">
import base64, json

picture = enlarge(scan(sharpness=1, speckle=0.08), 4)
png = png_bytes(picture, border=48)
question = ("Transcribe this table. Reply with JSON only: a list of 4 rows, each a list of 5 strings, without the header. "
            "Copy what is printed. Use an empty string for a cell where nothing is printed.")
message = {"role": "user", "content": [
    {"type": "image", "source": {"type": "base64", "media_type": "image/png",
                                 "data": base64.b64encode(png).decode("ascii")}},
    {"type": "text", "text": question}]}

try:
    reply = chat([message], provider="anthropic", max_tokens=1024)
except LLMError as e:
    reply = None
    print("No Anthropic key, so nothing was sent." if e.kind == "no_key" else f"Nothing was read. {e.message}")

if reply:
    text = reply["text"]
    print(reply["model"], reply["usage"])
    try:
        table = json.loads(text[text.index("["):text.rindex("]") + 1])
        assert len(table) == 4 and all(len(row) == 5 for row in table), "not 4 rows of 5 cells"
        print(f"cells right: {cells_right(table):.0%}, wrong: {wrong_cells(table)}")
    except (ValueError, TypeError, AssertionError) as e:
        print("Not the table we asked for:", e, text[:300])
</script>
</py-cell>

One picture is one try, not a comparison. For a real answer use your 20 tables, and score every method on the same pictures. The prompt matters as well: ask it to copy, and give it a way to say "empty".

### What makes real tables hard

- **Merged cells.** A header "2026" above "Q1" and "Q2". Each value needs both headers, so write the merged header into every column below it.
- **No lines.** Many tables are only aligned, like ours. The columns are in the gaps.
- **Two lines in one cell.** Read line by line, one row becomes two. A row with an empty first cell is a warning sign.
- **Tables over two pages.** The second half has no header, or a repeated one.
- **Numbers.** `1.234` is one number in Germany and another in the UK. Copy first, convert later, and keep both.
- **Handwriting, stamps, ticks.** Put them in their own group in your test set. An average hides them.

### One score for a whole table

Our cell accuracy works because we know the table has 4 rows and 5 columns. If a method drops the second row, a comparison place by place marks everything after it as wrong. Benchmarks therefore use [[TEDS|teds]], a similarity based on tree edit distance. It writes both tables as trees of rows and cells, and counts the smallest number of changes that turns one into the other. 1 means the same table.

For your own test set, match rows by their name first, then compare cells. That tells you which customer row is wrong, and a TEDS of 0.93 does not. Its weakness is that it is about likeness. `13.00` for `10.00` costs a sliver of the score and all of the trust.

### What to keep from a scan

Store with every page the picture, the raw output, the program with its version, and the score of doubt. pypdf's documentation describes scanners that put their own OCR text behind the picture. Such a file looks as if it had real text. Treat that text as an old, unscored guess.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Values sit one column too far left | Split at blanks, with an empty cell | A test table with holes in it |
| The left columns are right and the right ones are rubbish | A tilted page | Accuracy per column |
| Nothing at all from some pages | Upside down, or sideways | Letters per page |
| Good scores, angry users | Letters were scored, not cells | Score cells |
| Names corrected into other names | A dictionary inside the OCR | Tesseract's docs suggest switching it off for text that is not made of dictionary words |
| Fees where the page has none | A model filled a hole | Compare empty cells separately |
| Totals fail on one supplier | Decimal comma | Convert per source, not by guess |

### In production

- **Route each page.** Real text: parse. Poor or no text: read the picture. Do not pay for a vision model on pages that hold exact text.
- **Batch it.** Nobody waits for an import. See [batching for cost](#/l/12-production/batching-for-cost).
- **Watch the empty cells**, rows per page and the share sent to a person, for each source. A new template shows up there first.
- **Two readers.** Read with two different methods and send only the cells where they differ to a person. It costs twice, and it misses what both get wrong.
- **A scan can hold instructions.** Text in a picture reaches a vision model like any other text. See [injection through documents](#/l/9-rag/injection-through-documents).

### Harder exercises

1. Write a check that uses this table's pattern: for SMALL, MEDIUM and LARGE the fee on day 15 is twice the fee on day 8. Does it catch `13.00`? What happens the day the prices change?
2. Correct names: replace a size that is not known by the known one with the fewest different letters. When is that dangerous?
3. Read three scans of the same page (three seeds) and let the letters vote. How many wrong cells are left at 8% dirt?
4. Add a row that `TYPED_BY_US` lacks and compare tables by row name. Report dropped rows, invented rows and wrong cells apart.

### Interview questions

**An OCR vendor claims 99% accuracy. What do you ask?**
Of what: letters, words or cells? At 99% of letters, a cell of five letters is right 95% of the time. Then: on which documents, and does it count empty cells and dropped rows? Then I would run it on 20 of our own tables.

**Would you replace an OCR pipeline with a vision model?**
I would measure both on the same scans. One 2026 benchmark found that general vision models lose less on poor pages. A vision model can also write a value that is not on the page, so I would keep code checks, and compare with the OCR text where I have it.

**How do you find errors when you have no truth?**
Form checks, sums where the table has totals, agreement between two methods, and a random sample read by a person. The sample is the only one that shows well-formed mistakes in general.

**A table is in the index, and answers about it are wrong. Where do you look?**
At the stored row. Is it whole, does it carry its headers, are empty cells marked? Then at the picture and the letters. The model comes last.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A table row has an empty cell, and every letter is read correctly. How can the row still be wrong, and what prevents it?

<div slot="answer">

If the words are handed out by count, everything after the hole slides one column to the left, and a weight limit becomes a fee. Place each word by its position, under the header it overlaps, and keep empty cells as empty.

</div>
</recall-q>
<recall-q id="r2">

98% of letters are right. About what share of five-letter cells is right, and why does it matter?

<div slot="answer">

0.98 multiplied by itself five times, about 90%. One cell in ten is wrong. A cell is only right when all its letters are, so score cells, not letters.

</div>
</recall-q>
<recall-q id="r3">

Which mistakes does a check on form catch, which not, and what helps with the rest?

<div slot="answer">

It catches broken values such as `3 5O`. It misses well-formed wrong ones, such as `13.00` for `10.00`, or a value in a cell that is empty on the page. Totals, a second method, low margins and a random sample read by a person help with those.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="tesseract-improve-quality,puredocbench-2026,pubtabnet-teds-2019,docling-technical-report,anthropic-pdf-support,alan-llm-document-pipeline"></res-list>
