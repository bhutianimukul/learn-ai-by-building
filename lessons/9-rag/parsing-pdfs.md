---
id: 9-rag/parsing-pdfs
title: Getting data in 1: PDFs
build: A small PDF reader from nothing. Unzip the page, turn drawing commands into lines, put two columns in reading order, remove headers and page numbers, and count how many facts survive each step.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["python-comprehensions"]
widget: parsing-pdfs
sources:
  - Adobe, PDF 32000-1:2008 (the PDF 1.7 standard) | https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf | 2008
  - pypdf, Extract text from a PDF | https://pypdf.readthedocs.io/en/stable/user/extract-text.html | opened 2026-12-26
  - PyMuPDF, Recipes: text | https://pymupdf.readthedocs.io/en/latest/recipes-text.html | opened 2026-12-26
  - Docling Technical Report | https://arxiv.org/abs/2408.09869 | 2024
---

Before you can search a document, you need its text. A PDF does not store text the way you read it. It stores commands that draw letters at positions. Turning those back into sentences is called parsing, and a mistake here raises no error: the search simply never finds the sentence. You build a small parser and measure what each step saves.

### What runs on this page

- **One PDF of three pages**, a depot guide of the invented company Brindle Lockers. We wrote its text and our code builds the file. It is a valid PDF, but a simple one. Real files are messier.
- **The parser is yours**, in plain Python. The Pyodide version this site uses ships no PDF package, so nothing is hidden behind a library.
- **No model runs here.** We score with eight sentences from the guide, the **facts**. A fact counts when the whole sentence is in the text, in one piece.

## Predict

Page 2 of the guide has two columns:

```
it sticks 3 times in one week.            4. Keys
3. Heavy parcels                          A driver signs for each depot key.
One person may lift up to 15 kg. A par-   A copy is not allowed. A lost key
cel between 15 and 30 kg needs two        must be reported within 2 hours. The self-
people. Above 30 kg, refuse the parcel    service lockers need no key.
and call the depot.
```

<predict-q id="p-order" kind="choice">

A parser knows where every line sits. It sorts the lines from top to bottom, and left to right at the same height. What comes right after "A lost key" in its text?

- "must be reported within 2 hours"
- <span data-correct>"cel between 15 and 30 kg needs two"</span>
- Nothing. The parser reports an error

<div slot="reveal">

**"cel between 15 and 30 kg needs two".** The next line down belongs to the left column. The text becomes "A lost key cel between 15 and 30 kg needs two must be reported within 2 hours."

Every letter is right and the order is wrong. No error is raised. Someone who asks how fast to report a lost key now depends on a sentence that no longer exists.

</div>
</predict-q>

## Play

The box draws a page as bars, one for each piece of text, numbered in the order the parser reads them. Below it is the text that comes out. Three things to try:

1. It opens on page 2, **top to bottom**. Follow the numbers. How many of the eight facts are whole?
2. Press **by column**, then switch on **drop repeated lines** and **join split words**. Which fact is still broken?
3. Keep those settings and go to **page 3**, the table. What happened to the fees?

<page-lab id="lab"></page-lab>

The player follows your page from its stored bytes to its text.

<flow-player flow="bytes-to-text" input-from="#lab" title="From stored bytes to text"></flow-player>

## The idea

A PDF page is a program for a pen. "Go to this point. Draw these letters. Go to that point." The pen may draw the page in any order, and the result on paper is the same.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 220" role="img" aria-label="A page is a list of drawing commands: go to x 72, y 700, draw the letters. It does not say this is a heading, a column or a page number.">
  <text x="12" y="30" font-size="19">what the file says</text>
  <text x="26" y="58" font-size="17">at 72, 700 draw "3. Heavy…"</text>
  <text x="26" y="82" font-size="17">at 324, 700 draw "4. Keys"</text>
  <path class="ink hl" d="M12 92 Q130 100 270 91"/>
  <text x="12" y="130" font-size="19">what it does not say</text>
  <text x="26" y="158" font-size="17">heading · column · table</text>
  <text x="26" y="182" font-size="17">page number · next line</text>
  <text x="12" y="210" font-size="15" class="soft">you put that back, by guessing well</text>
</svg>
</figure>

The pypdf documentation says it plainly: "there is no information what the header, footer, page numbers, tables, and paragraphs are." <claim-tag kind="documented"></claim-tag> So a parser guesses from positions. Four guesses matter most:

| Question | What the file gives | The guess |
|---|---|---|
| Where does a word end? | A jump of the pen | A big jump is a space |
| Which line comes next? | x and y of each piece | Find the columns, read each one down |
| Is this line content? | The same line on every page | Then it is a header or footer |
| Is this hyphen real? | A line that ends in `-` | Usually not: join the halves |

Think of a log file whose lines were written by several threads with no timestamps. Every line is intact, and the story is gone. The comparison stops here: a log could have had timestamps. Most PDFs never had a reading order written down.

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="Two orders for the same page. Top to bottom, crossed out: the eye jumps across the gap between the columns on every line. By column: down the left column, then down the right one.">
  <path class="ink" d="M20 34 L90 34 M20 58 L90 58 M20 82 L90 82 M120 34 L190 34 M120 58 L190 58 M120 82 L190 82"/>
  <path class="ink no" d="M24 26 L186 26 L24 50 L186 50 L24 74 L186 74"/>
  <text x="30" y="118" font-size="18">top to bottom</text>
  <text x="30" y="140" font-size="15" class="soft">mixes two stories</text>
  <path class="ink" d="M260 34 L330 34 M260 58 L330 58 M260 82 L330 82 M360 34 L430 34 M360 58 L430 58 M360 82 L430 82"/>
  <path class="ink hl" d="M250 28 L250 92 L346 92 L346 28 M340 38 L346 26 L352 38"/>
  <text x="272" y="118" font-size="18">column by column</text>
  <text x="262" y="140" font-size="13.5" class="soft">the gap in the middle is the clue</text>
</svg>
</figure>

## Code along

Four steps. Replace each `____` and press **Run**. `GUIDE_PDF` holds the bytes of the file.

### Step 1: from pen moves to words

The cell first prints what the file stores for page 1: compressed bytes, which `zlib` unzips into commands. In each command, `Tm` sets the position and `TJ` draws a list. The list holds pieces of text, and numbers that move the pen between them.

This file never writes a space. A number near −278 is the gap between two words. The small numbers inside a word are [[kerning]]: they push two letters closer together or further apart. Tell them apart.

<py-cell id="s1-words" title="Step 1 · which jumps are spaces?" uses="paper_page">
<script type="text/x-python" data-part="starter">
import zlib

stored = page_bytes(GUIDE_PDF, 1)
print("stored:  ", stored[:14], "...", len(stored), "bytes")
commands = zlib.decompress(stored).decode("latin-1").split("\n")
print("unzipped:", commands[1])

def join_pieces(parts):
    text = ""
    for p in parts:
        if isinstance(p, str):
            text += p
        elif ____:                   # did the pen move as far as a space?
            text += " "
    return text

parts = pieces(commands[1])          # pieces() is given: the TJ list as a Python list
print("pieces:  ", parts)
print("text:    ", join_pieces(parts))
</script>
<script type="text/x-python" data-part="solution">
import zlib

stored = page_bytes(GUIDE_PDF, 1)
print("stored:  ", stored[:14], "...", len(stored), "bytes")
commands = zlib.decompress(stored).decode("latin-1").split("\n")
print("unzipped:", commands[1])

def join_pieces(parts):
    text = ""
    for p in parts:
        if isinstance(p, str):
            text += p
        elif p < -150:               # did the pen move as far as a space?
            text += " "
    return text

parts = pieces(commands[1])          # pieces() is given: the TJ list as a Python list
print("pieces:  ", parts)
print("text:    ", join_pieces(parts))
</script>
<script type="text/x-python" data-part="check">
_a = join_pieces(["its", -278, "loc", -15, "ker"])
assert _a != "its loc ker", "You got 'its loc ker'. The -15 is kerning, a tiny push inside a word. Only a big negative number is a space: p < -150."
assert _a == "its locker", f"['its', -278, 'loc', -15, 'ker'] should give 'its locker'. Yours gave {_a!r}. The space is the large NEGATIVE number, so the test is p < -150."
assert join_pieces(["T", 74, "he", -278, "depot"]) == "The depot", f"A positive number pulls letters together, so it is never a space. Yours gave {join_pieces(['T', 74, 'he', -278, 'depot'])!r}."
assert join_pieces(["two", -300, "words"]) == "two words", "Do not test for exactly -278: gaps differ from file to file. Use a limit between kerning and a space, such as p < -150."
</script>
<div data-hint>Look at the printed pieces. Word gaps are near −278 and kerning is −15 or 74. Any limit in between works.</div>
<div data-hint><code>p &lt; -150</code></div>
</py-cell>

The limit is a guess that fits this font. Real parsers compare the jump with the width of the font's letters.

### Step 2: put the lines in reading order

`page_lines(GUIDE_PDF, 2)` runs step 1 on a whole page. It returns `(x, y, text)` for every line, in the order the file draws them. In a PDF, y counts **up** from the bottom of the page. The left column starts at x = 72 and the right one at x = 324. The empty strip between them is called the [[gutter]]. The middle of the page, 306, lies inside it.

<py-cell id="s2-columns" title="Step 2 · read down, then across" uses="paper_page">
<script type="text/x-python" data-part="starter">
def by_column(lines, gutter=306):
    left = [l for l in lines if ____]             # l is (x, y, text)
    right = [l for l in lines if l not in left]
    def down(column):
        return sorted(column, key=lambda l: ____)      # the highest line on the page first
    return down(left) + down(right)

page = page_lines(GUIDE_PDF, 2)
print("AS DRAWN")
for x, y, text in page[:4]:
    print(f"  {x:4} {y:4}  {text}")
print("BY COLUMN")
for x, y, text in by_column(page):
    print(f"  {x:4} {y:4}  {text}")
</script>
<script type="text/x-python" data-part="solution">
def by_column(lines, gutter=306):
    left = [l for l in lines if l[0] < gutter]    # l is (x, y, text)
    right = [l for l in lines if l not in left]
    def down(column):
        return sorted(column, key=lambda l: -l[1])     # the highest line on the page first
    return down(left) + down(right)

page = page_lines(GUIDE_PDF, 2)
print("AS DRAWN")
for x, y, text in page[:4]:
    print(f"  {x:4} {y:4}  {text}")
print("BY COLUMN")
for x, y, text in by_column(page):
    print(f"  {x:4} {y:4}  {text}")
</script>
<script type="text/x-python" data-part="check">
_t = [l[2] for l in by_column(page_lines(GUIDE_PDF, 2))]
assert len(_t) == 13, f"The page has 13 lines and all of them must come back. You returned {len(_t)}."
assert _t[0] != "Page 2 of 3", "Your text starts at the bottom of the page. y counts up from the bottom, so the highest line has the LARGEST y. Sort by -l[1]."
assert _t.index("3. Heavy parcels") < _t.index("4. Keys"), "The right column came first. left should hold the lines whose x is smaller than the gutter: l[0] < gutter."
assert _t[0] == "Brindle Lockers: depot guide", f"The first line should be the header at the top of the page. Yours is {_t[0]!r}. The sort key is -l[1], the height."
_i = _t.index("A copy is not allowed. A lost key")
assert _t[_i + 1].startswith("must be reported"), f"After 'A lost key' should come 'must be reported within 2 hours'. Yours has {_t[_i + 1]!r}. Split on x first, then sort each column by height."
</script>
<div data-hint>x is <code>l[0]</code> and y is <code>l[1]</code>. A line is in the left column when it starts left of the gutter.</div>
<div data-hint><code>l[0] &lt; gutter</code> and <code>-l[1]</code></div>
</py-cell>

The file drew the right column of page 2 before the left one. We built it that way, because the order of drawing is up to the program that made the file. PyMuPDF's documentation gives a common case: headers "inserted in a separate step" come out at the end of the page.

### Step 3: remove headers and page numbers

A sentence starts at the bottom of page 1 and ends at the top of page 2. Between the halves sit a page number and a header. They also repeat the same words in every chunk you index later.

The rule: a line that is on **every** page at the same height is not content. Page numbers differ by one digit, so replace every number with `#` before you compare.

<py-cell id="s3-repeats" title="Step 3 · what repeats on every page" uses="paper_page" needs="s1-words,s2-columns">
<script type="text/x-python" data-part="starter">
import re

def shape(line):
    x, y, text = line
    return (y, re.sub(r"\d+", ____, text))        # "Page 1 of 3" and "Page 2 of 3" must become equal

def drop_repeats(pages):
    seen = {}                                     # shape -> on how many pages
    for lines in pages:
        for s in {shape(l) for l in lines}:
            seen[s] = seen.get(s, 0) + 1
    return [[l for l in lines if ____] for lines in pages]      # keep what is NOT on every page

pages = [page_lines(GUIDE_PDF, n) for n in (1, 2, 3)]
kept = drop_repeats(pages)
for before, after in zip(pages, kept):
    print(len(before), "lines ->", len(after), "  dropped:", [l[2] for l in before if l not in after])
</script>
<script type="text/x-python" data-part="solution">
import re

def shape(line):
    x, y, text = line
    return (y, re.sub(r"\d+", "#", text))         # "Page 1 of 3" and "Page 2 of 3" must become equal

def drop_repeats(pages):
    seen = {}                                     # shape -> on how many pages
    for lines in pages:
        for s in {shape(l) for l in lines}:
            seen[s] = seen.get(s, 0) + 1
    return [[l for l in lines if seen[shape(l)] < len(pages)] for lines in pages]      # keep what is NOT on every page

pages = [page_lines(GUIDE_PDF, n) for n in (1, 2, 3)]
kept = drop_repeats(pages)
for before, after in zip(pages, kept):
    print(len(before), "lines ->", len(after), "  dropped:", [l[2] for l in before if l not in after])
</script>
<script type="text/x-python" data-part="check">
_k = drop_repeats([page_lines(GUIDE_PDF, n) for n in (1, 2, 3)])
_all = [l[2] for p in _k for l in p]
assert _all, "Everything was dropped. Keep a line when its shape is on fewer pages than there are: seen[shape(l)] < len(pages)."
assert not any(t.startswith("Page ") for t in _all), "The page numbers are still there. 'Page 1 of 3' and 'Page 2 of 3' differ. Replace every number with the same sign, such as '#'."
assert "Brindle Lockers: depot guide" not in _all, "The header is still there. It is on all three pages, so its count equals len(pages), and it should not be kept."
assert [len(p) for p in _k] == [11, 11, 17], f"Pages should keep 11, 11 and 17 lines. Yours keep {[len(p) for p in _k]}."
_two = drop_repeats([[(72, 700, "Note"), (72, 1, "a")], [(72, 700, "Note"), (72, 1, "b")], [(72, 1, "c")]])
assert (72, 700, "Note") in _two[0], "A line on two of three pages was dropped. The rule here is every page: seen[shape(l)] < len(pages)."
</script>
<div data-hint>Any fixed text works in the first gap, as long as it is the same for every number: <code>"#"</code>.</div>
<div data-hint><code>seen[shape(l)] &lt; len(pages)</code>: on fewer pages than there are.</div>
</py-cell>

### Step 4: join the lines, and count the facts

One guess is left. A line that ends in `-` was usually split by the program that set the page. Join the halves when the next line starts with a small letter. Then run the whole chain.

<py-cell id="s4-text" title="Step 4 · running text, and the score" uses="paper_page" needs="s1-words,s2-columns,s3-repeats">
<script type="text/x-python" data-part="starter">
def to_text(lines):
    text = ""
    for x, y, line in lines:
        if text.endswith("-") and line[:1].islower():
            text = ____                           # drop the hyphen, add the line with no space
        else:
            text += " " + line
    return text.strip()

pages = [page_lines(GUIDE_PDF, n) for n in (1, 2, 3)]
def flat(pages):
    return [line for page in pages for line in page]

ways = {"as drawn":            flat(pages),
        "top to bottom":       flat(top_to_bottom(p) for p in pages),
        "by column":           flat(by_column(p) for p in pages),
        "by column, cleaned":  flat(by_column(p) for p in drop_repeats(pages))}
for name, lines in ways.items():
    print(f"{name:20} {len(facts_in(to_text(lines)))} of {len(FACTS)} facts")

best = to_text(ways["by column, cleaned"])
print("still broken:", [f for f in FACTS if f not in best])
</script>
<script type="text/x-python" data-part="solution">
def to_text(lines):
    text = ""
    for x, y, line in lines:
        if text.endswith("-") and line[:1].islower():
            text = text[:-1] + line               # drop the hyphen, add the line with no space
        else:
            text += " " + line
    return text.strip()

pages = [page_lines(GUIDE_PDF, n) for n in (1, 2, 3)]
def flat(pages):
    return [line for page in pages for line in page]

ways = {"as drawn":            flat(pages),
        "top to bottom":       flat(top_to_bottom(p) for p in pages),
        "by column":           flat(by_column(p) for p in pages),
        "by column, cleaned":  flat(by_column(p) for p in drop_repeats(pages))}
for name, lines in ways.items():
    print(f"{name:20} {len(facts_in(to_text(lines)))} of {len(FACTS)} facts")

best = to_text(ways["by column, cleaned"])
print("still broken:", [f for f in FACTS if f not in best])
</script>
<script type="text/x-python" data-part="check">
_g = to_text([(72, 700, "gets a re-"), (72, 684, "minder by"), (72, 668, "SMS.")])
assert "re-minder" not in _g, "The hyphen is still in 're-minder'. text[:-1] is the text without its last character."
assert "re minder" not in _g, "There is a space inside 'reminder'. Add the next line directly: text[:-1] + line."
assert _g == "gets a reminder by SMS.", f"Expected 'gets a reminder by SMS.' Yours is {_g!r}. The gap is text[:-1] + line."
assert to_text([(72, 700, "Room A-"), (72, 684, "Level 2")]) == "Room A- Level 2", "A hyphen before a capital letter should stay. Keep the test as it was given."
assert len(facts_in(best)) == 7, f"The whole chain should save 7 of 8 facts. Yours saves {len(facts_in(best))}. Keep the lines under to_text as they were."
</script>
<div data-hint><code>text[:-1]</code> is everything except the last character.</div>
<div data-hint><code>text[:-1] + line</code></div>
</py-cell>

Sorted top to bottom, 1 of 8 facts survives. By column and cleaned, 7 do. "As drawn" and "by column" both reach 6, so on this file the drawing order was lucky, and another file has another order. Dropping the repeated lines made the difference between 6 and 7: it saved "Report the locker if it sticks 3 times in one week.", which crosses the page break.

The one still broken is "The self-service lockers need no key." The hyphen in `self-` was real, and our rule made it `selfservice`. Switching the rule off would not mend it, and two more facts would break, at `re-` and `par-`. Every rule here is a guess, and each has a price.

## Break it

<break-it id="b1">

**Experiment 1: the same rule on a table.** Page 3 holds a table with four columns: the size, and the fee on day 8, day 15 and day 22. Run the column rule on it.

<predict-q id="b1-p" kind="number" answer="0">

The table has three rows of fees: Small, Medium and Large. In how many of them do all three fees stay next to their name?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a table is not two columns" uses="paper_page">
<script type="text/x-python" data-part="starter">
table = drop_repeats([page_lines(GUIDE_PDF, n) for n in (1, 2, 3)])[2]

print("BY COLUMN")
print(to_text(by_column(table)))
print()
print("TOP TO BOTTOM")
print(to_text(top_to_bottom(table)))
</script>
</py-cell>

<div slot="why">

**None.** The rule cut the table at x = 306, between day 8 and day 15. "Medium 3.50" is in one half, and "7.00 10.50" comes later, after "4.00 6.00". Nothing says any more which size pays 7.00.

On this page, top to bottom is right: "Medium 3.50 7.00 10.50". So **no single order is right for a whole document**. A parser must first decide what each part of a page is, then choose the order for that part. That first decision is called [[layout analysis|layout-analysis]].

Even the good version loses something: "7.00" is far from "Day 15". [The next lesson](#/l/9-rag/tables-scans-and-ocr) is about tables.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: letters with private numbers.** A font inside a PDF may number its letters as it likes: T is 33, h is 34, e is 35. A small table in the file, called [[ToUnicode]], can say which number is which letter. Some files leave it out. The page still looks right, because the font knows its own shapes.

`SECRET_PDF_NO_MAP` draws one sentence of 28 characters and has no such table.

<predict-q id="b2-p" kind="number" answer="0">

A parser reads each number as an ordinary character code. How many of the 28 characters come out right?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a text layer full of nonsense" uses="paper_page">
<script type="text/x-python" data-part="starter">
got = "".join(chr(code) for code in secret_codes(SECRET_PDF_NO_MAP))
print("on the page:", SECRET_TEXT)
print("parsed:     ", got)
print("right:", sum(a == b for a, b in zip(got, SECRET_TEXT)), "of", len(got))

def share_of_letters(text):
    return sum(ch.isalnum() for ch in text) / len(text)

print()
print(f"letters and digits, this page:  {share_of_letters(got):.0%}")
for n in (1, 2, 3):
    text = to_text(by_column(page_lines(GUIDE_PDF, n)))
    print(f"letters and digits, guide p. {n}: {share_of_letters(text):.0%}")
</script>
</py-cell>

<div slot="why">

**None.** And the page passes the obvious check: it has a [[text layer|text-layer]] of 28 characters. The standard says that without such information the letters can be shown, "but the characters cannot be converted to Unicode values".

A cheap test catches this case: only 4% of the output is letters or digits, against 74% to 77% on the pages of the guide. Send such a page to [[OCR|ocr]], which reads the picture instead. The test is not proof. A font that swaps letters for other letters would pass it, and then only known words help.

</div>
</break-it>

## In real models

What we expect to last:

- **The file stores positions, not structure.** A better library guesses better. It still guesses.
- **A wrong order is silent.** It shows up later as "the search is bad". Read the parsed text before you tune anything else.
- **Decide per page, or per part of a page.** One file can mix prose, tables and scans.
- **For a file born as text, read the text.** pypdf's documentation advises against using OCR for everything: a parser "will never confuse characters. It just reads what is in the file."

<right-now checked="2026-12-26">

**Three Python packages people start from.** Versions and licences read from PyPI on 26 December 2026.

| Package | Version | Licence | What it does |
|---|---|---|---|
| pypdf | 7.4.2 | BSD-3-Clause | Text extraction. "pypdf is not OCR software." |
| PyMuPDF | 2.3 | AGPL 3.0 or a commercial licence | Text with positions, sorting, `find_tables()` |
| Docling | 2.159.2 | MIT | Models for layout and tables, OCR when wanted |

Check the licence before you build on one. AGPL has conditions for software you offer over a network: ask whoever handles licences at your company. We ran none of these three for this lesson. None of them is among the 357 packages of Pyodide 314.0.8.

Sources: [pypdf](https://pypi.org/project/pypdf/) · [PyMuPDF](https://pypi.org/project/PyMuPDF/) · [Docling](https://pypi.org/project/docling/) · [Pyodide 314.0.8 package list](https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide-lock.json)

</right-now>

### A real tool on the same file

We ran one existing program, `pdftotext` 26.03.0 from Poppler, on the guide. It has three modes, and we counted the facts in each output without joining hyphens.

| Command | Order it gave | Facts whole |
|---|---|---|
| `pdftotext guide.pdf` | top to bottom, across both columns | 1 of 8 |
| `pdftotext -raw guide.pdf` | as drawn | 4 of 8 |
| `pdftotext -layout guide.pdf` | side by side, as on paper | 1 of 8 |

With the hyphens joined, "as drawn" gives 6, as in your step 4. This is one tiny file with a narrow gutter, so it says nothing about how good the tool is on real documents. It shows that the **setting** decides, and that you must look.

**What to do with this as an engineer**

1. Take ten real files. Read the parsed text next to the page, before any chunking.
2. Write down 20 sentences that people will ask about. Count how many survive parsing, for each library and setting.
3. Keep the page number and the position with every line. [Citations](#/l/9-rag/citations) need them.
4. Send pages with no text, or with nonsense, down another path. Never index them silently.
5. Store the parser's name and version with the text. When it changes, parse again.

## Go deeper

### What the standard promises

The PDF standard does have a place for structure. A [[tagged PDF|tagged-pdf]] carries a second description: this is a heading, this is a table, this comes next. When the tags are there and right, use them. Many files have none, and a library has to be asked to read them.

For all other files, the standard gives advice, not a promise. It notes that text extraction works better when strings "are as long as possible and are shown in natural reading order". It is a note to the makers of files. <claim-tag kind="documented"></claim-tag>

Spaces are the same story. In a tagged file, the spaces between words must be there as characters. In other files a program may move the pen instead, as ours does.

### Exercise: find the gutter yourself

Step 2 was told that the gutter is at 306. Find it from the lines instead. Each line covers a stretch from its start to its end. Sort the stretches, walk from left to right, and remember how far the text has reached. The widest gap that no line crosses is the gutter. It is the interval-merging problem you may know from calendars.

We estimate the end of a line as 5 points for each letter, half the font size. A real parser adds up the widths stored in the font.

<py-cell id="d1-gutter" title="Exercise · find_gutter" uses="paper_page">
<script type="text/x-python" data-part="starter">
def find_gutter(lines):
    """The middle of the widest empty strip between lines, or None when there is no strip."""
    spans = sorted((x, x + 5 * len(text)) for x, y, text in lines)
    widest, middle = 0, None
    reach = spans[0][1]                        # how far to the right the text goes so far
    for start, end in spans[1:]:
        if start - reach > widest:
            widest, middle = start - reach, ____      # halfway between reach and start
        reach = ____
    return middle

clean = drop_repeats([page_lines(GUIDE_PDF, n) for n in (1, 2, 3)])
for n, lines in enumerate(clean, start=1):
    print("page", n, "gutter:", find_gutter(lines))
</script>
<script type="text/x-python" data-part="solution">
def find_gutter(lines):
    """The middle of the widest empty strip between lines, or None when there is no strip."""
    spans = sorted((x, x + 5 * len(text)) for x, y, text in lines)
    widest, middle = 0, None
    reach = spans[0][1]                        # how far to the right the text goes so far
    for start, end in spans[1:]:
        if start - reach > widest:
            widest, middle = start - reach, (reach + start) / 2      # halfway between reach and start
        reach = max(reach, end)
    return middle

clean = drop_repeats([page_lines(GUIDE_PDF, n) for n in (1, 2, 3)])
for n, lines in enumerate(clean, start=1):
    print("page", n, "gutter:", find_gutter(lines))
</script>
<script type="text/x-python" data-part="check">
_two = [(0, 9, "x" * 10), (0, 8, "x" * 20), (200, 9, "x" * 10)]
assert find_gutter(_two) == 150, f"The left text reaches 100 and the right text starts at 200, so the middle is 150. Yours is {find_gutter(_two)}. Use (reach + start) / 2."
_title = [(0, 10, "x" * 60), (10, 9, "x" * 10), (200, 9, "x" * 10)]
assert find_gutter(_title) is None, f"A title from 0 to 300 crosses the whole page, so there is no empty strip. Yours is {find_gutter(_title)}. A shorter line after it must not move `reach` back: reach = max(reach, end)."
assert 267 < find_gutter(clean[1]) < 324, "On page 2 the gutter lies between 267 and 324."
</script>
<div data-hint>The strip runs from <code>reach</code> to <code>start</code>. Its middle is the average of the two.</div>
<div data-hint><code>reach</code> may only grow: <code>max(reach, end)</code>.</div>
</py-cell>

Two lessons come out of this cell. A single title across the page closes the gutter, so a real parser looks for the strip in one block of the page at a time. Then it cuts the page into blocks, and each block again. That method is known as a recursive XY-cut.

And page 3 has a "gutter" too, because a table is full of empty strips. The shape of the text tells them apart. In our table, four pieces share each height. In our prose, at most two do.

### Exercise: read the font's private numbers

`SECRET_PDF` is the same page with its ToUnicode table. `letter_map` returns that table as text. A line such as `<21> <0054>` says that number 0x21 is the character U+0054, which is T.

<py-cell id="d2-map" title="Exercise · decode with ToUnicode" uses="paper_page">
<script type="text/x-python" data-part="starter">
import re

def decode(codes, table):
    letters = {}
    for code, char in re.findall(r"<(\w\w)> <(\w{4})>", table):
        letters[int(code, 16)] = ____             # the character with this number, in base 16
    # A number that is not in the table becomes the sign for "unknown", never a guess
    return "".join(letters.get(c, ____) for c in codes)

table = letter_map(SECRET_PDF)
print(table.split("beginbfchar")[1][:44])
print(decode(secret_codes(SECRET_PDF), table))
print(decode([33, 34, 35, 99], table))
</script>
<script type="text/x-python" data-part="solution">
import re

def decode(codes, table):
    letters = {}
    for code, char in re.findall(r"<(\w\w)> <(\w{4})>", table):
        letters[int(code, 16)] = chr(int(char, 16))      # the character with this number, in base 16
    # A number that is not in the table becomes the sign for "unknown", never a guess
    return "".join(letters.get(c, "\ufffd") for c in codes)

table = letter_map(SECRET_PDF)
print(table.split("beginbfchar")[1][:44])
print(decode(secret_codes(SECRET_PDF), table))
print(decode([33, 34, 35, 99], table))
</script>
<script type="text/x-python" data-part="check">
_d = decode(secret_codes(SECRET_PDF), letter_map(SECRET_PDF))
assert _d == SECRET_TEXT, f"Expected {SECRET_TEXT!r}. Yours is {_d!r}. The table's numbers are in base 16: chr(int(char, 16))."
_u = decode([33, 99], letter_map(SECRET_PDF))
assert _u != "T", "An unknown number vanished. Put a visible sign in its place, so that you can count how many letters were lost: '\\ufffd'."
assert _u == "T\ufffd", f"99 is not in the table, so it should become '\\ufffd'. Yours gave {_u!r}. chr(99) would be a guess: the letter c, which is not on the page."
</script>
<div data-hint><code>int("0054", 16)</code> is 84, and <code>chr(84)</code> is T.</div>
<div data-hint>The usual sign for an unknown character is <code>"\ufffd"</code>, shown as �.</div>
</py-cell>

Count the � signs on each page. They are the best alarm you get, because the parser is telling you what it could not read.

<figure class="hand-note">
<svg viewBox="0 0 460 180" role="img" aria-label="Three kinds of page, three ways to read them. Good text: parse. No text: OCR. Nonsense text: OCR as well, and do not trust the text layer.">
  <text x="12" y="30" font-size="20">look at each page first</text>
  <text x="26" y="66" font-size="18">text, and it reads well</text>
  <path class="ink" d="M250 60 L290 60 M281 54 L292 60 L281 66"/>
  <text x="304" y="66" font-size="18">parse it</text>
  <text x="26" y="100" font-size="18">no text at all</text>
  <path class="ink" d="M250 94 L290 94 M281 88 L292 94 L281 100"/>
  <text x="304" y="100" font-size="18">a scan: OCR</text>
  <text x="26" y="134" font-size="18">text, but nonsense</text>
  <path class="ink" d="M250 128 L290 128 M281 122 L292 128 L281 134"/>
  <text x="304" y="134" font-size="18">OCR too</text>
  <path class="ink hl" d="M24 142 Q100 149 190 141"/>
  <text x="26" y="168" font-size="15" class="soft">the third one passes the check "has a text layer"</text>
</svg>
</figure>

### A third kind of page: scanned, with text behind it

pypdf's documentation names three types of file: born digital, scanned, and scanned with OCR text stored behind the picture. The third type looks healthy to a parser, but its text is some scanner's old guess. pypdf recommends running OCR yourself in that case, since "errors can accumulate". A page-wide picture together with a text layer is the sign to look for.

### Rules, or a model for the layout?

| | Rules on positions, as here | A layout model, as in Docling |
|---|---|---|
| How it decides | Gaps, heights, repeats | It looks at the page and marks titles, text, tables, headers |
| Strong when | The files come from one source and look alike | The files come from everywhere |
| Fails by | Meeting a layout you wrote no rule for | Marking a part wrongly |
| Cost | Tiny | A model on every page. The 2024 report gives 2 to 6 seconds on a CPU for one typical table |
| Debugging | Read the rule | Look at the boxes it drew |

Both take the letters from the text layer when there is one. Docling's report says it matches the predicted table structure "back to the PDF cells" to avoid reading the text again from the picture. The model finds the boxes and the file supplies the letters.

A sensible order: rules first, count the facts, and add the model for the pages that fail. In between is a library's own sorting. PyMuPDF's `sort=True` sorts "from top-left to bottom-right". You have seen what that does to two columns.

### Which mistake to prefer

- **Dropping repeats** can remove content. A warning printed on every page, or a table header that continues on each page, looks like a header. Log what you drop, and read the log once per source.
- **Joining hyphens** made `selfservice`. Leaving them makes `re- minder`. Keyword search misses both. A better rule asks whether the joined word appears elsewhere in your documents.
- **When unsure, keep more.** A page number inside a chunk is noise. A missing warning is a wrong answer.

[Cleaning and metadata](#/l/9-rag/cleaning-and-metadata) goes on from here, and [chunking](#/l/9-rag/chunking) needs the headings that you save now.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Sentences that mix two subjects | Two columns read top to bottom | Print one two-column page as text |
| `ofthe`, or `loc ker` | The limit for a space is wrong for this font | Count very long words and single letters |
| A search for a common word returns every page | Headers and footers were indexed | List the lines that appear on most pages |
| A page has text and is never found | Private letter numbers, with no table | Share of letters and digits, share of known words |
| Some pages are empty | Scans inside a normal PDF | Characters per page, sorted |
| A deleted sentence is still found | The index still holds the old version | See [keeping an index in sync](#/l/9-rag/keeping-an-index-in-sync) |
| Words nobody can see on the page | White or tiny text, sometimes planted | Compare with OCR of the page. See [injection through documents](#/l/9-rag/injection-through-documents) |

### In production

- **A PDF is input from a stranger.** It is a complex format, and a small file can unzip into a huge one. Parse in a separate process, with limits on time, memory and pages.
- **Count per page**: characters, share of letters, � signs, lines dropped. A sudden change for one source means its template changed.
- **Keep the original file.** Parsers improve, and you will want to parse again.
- **Encrypted and broken files** go to a list that somebody reads. "0 pages parsed" must not look like success.
- **Keep ten awkward pages as tests**, each with the sentences that must survive. Run them when you upgrade the library.

### Harder exercises

1. Write `is_table(lines)`: true when at least three heights hold three or more pieces. Then choose the order for each page by itself, and check that all three pages come out right.
2. Fix `selfservice`. Keep the hyphen unless the joined word is in a set of known words. Where will you get the set, and what does the rule do to a new product name?
3. Change the limit in step 1 to −10, then to −300, and count the facts. Which mistake is worse for keyword search?
4. In `drop_repeats`, a chapter title that changes every few pages survives. Change the rule to "on at least 60% of the pages at this height", and find an input where that removes real content.

### Interview questions

**Our RAG system gives poor answers on PDFs. Where do you start?**
At the parsed text, not at the model. Take questions that failed and look for the sentence that answers each one in the parsed text. If it is not there whole, no search setting can find it. Then look at columns, headers, tables and scans, in that order.

**Why is extracting text from a PDF hard, when copying from the screen works?**
The file stores letters at positions. It does not store words, lines or order. The viewer that lets you copy makes the same guesses as a parser, and it gets columns and tables wrong too.

**Would you use OCR for every page, to have one path?**
Not for files born as text. The characters in the file are exact, and OCR can confuse them. Use it for pages with no text or with nonsense, and decide per page.

**How do you test a parser?**
With sentences that must survive, chosen from real documents before you look at the output. Add the awkward pages: two columns, a table, a page break in a sentence, a scan. Run the set on every change of library or setting.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

What does a PDF store for a line of text, and name three things it does not store.

<div slot="answer">

A position, and the letters to draw there, with small moves of the pen between them. It does not store what is a word gap, a column, a heading, a table, a header or a page number, or which line comes next. A parser guesses all of that.

</div>
</recall-q>
<recall-q id="r2">

A two-column page is sorted top to bottom. What comes out? And what does the column rule do to a table?

<div slot="answer">

The two columns are mixed line by line: every letter is right and the sentences are gone. On the guide, 1 of 8 facts survived. The column rule cuts a table in half, so the fees lose their row. No single order is right for a whole document.

</div>
</recall-q>
<recall-q id="r3">

A page has a text layer. Name two reasons why you still may not trust it, and a cheap check for one of them.

<div slot="answer">

The font may number its letters privately with no ToUnicode table, so the text is nonsense: check the share of letters and digits, or of known words. Or the text was put there by a scanner's OCR, so it is an old guess: look for a picture that covers the whole page.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="pypdf-extract-text,pymupdf-text-recipes,pdf-32000-standard,docling-technical-report"></res-list>
