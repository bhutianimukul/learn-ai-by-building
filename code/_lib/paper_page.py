# Supplied for the lesson "Getting data in 1: PDFs" (9-rag/parsing-pdfs).
#
# A small PDF, built here byte by byte, and what is needed to read it with the standard library.
#
#   GUIDE_PDF   three pages of an invented depot guide for the invented company Brindle Lockers. Pages 1 and 2
#               have two columns, page 3 has a table. Every page has the same header line and a page number.
#   SECRET_PDF  one page whose font has its own private numbers for letters, with and without the table that
#               says which number is which letter. It leaves out the shapes of the letters, so a viewer cannot
#               show it properly. It exists to show what a parser sees.
#
# This reads only PDFs as simple as these two. For real files use a PDF library.
# Standard library only.
import re
import zlib

HEADER = "Brindle Lockers: depot guide"
LEFT, RIGHT, TOP, LINE = 72, 324, 700, 16          # points (1/72 inch), from the BOTTOM left of the page

PAGE_1_LEFT = ["1. Parcels that are not collected",
               "A parcel stays in its locker for 7 days.",
               "On day 5 the customer gets a re-",
               "minder by SMS. On day 8 a driver takes",
               "the parcel back to the depot. The depot",
               "keeps it for 21 more days."]
PAGE_1_RIGHT = ["2. Doors that stick",
                "Clean the hinge first. If the door still",
                "sticks, lower the power of the motor",
                "to 60 percent and try again. Never lift",
                "a door with a tool. Report the locker if"]           # goes on at the top of page 2
PAGE_2_LEFT = ["it sticks 3 times in one week.",
               "3. Heavy parcels",
               "One person may lift up to 15 kg. A par-",
               "cel between 15 and 30 kg needs two",
               "people. Above 30 kg, refuse the parcel",
               "and call the depot."]
PAGE_2_RIGHT = ["4. Keys",
                "A driver signs for each depot key.",
                "A copy is not allowed. A lost key",
                "must be reported within 2 hours. The self-",
                "service lockers need no key."]
TABLE_X = [72, 200, 330, 450]
TABLE = [["Size", "Day 8", "Day 15", "Day 22"],
         ["Small", "2.00", "4.00", "6.00"],
         ["Medium", "3.50", "7.00", "10.50"],
         ["Large", "5.00", "10.00", "15.00"]]

# Eight sentences of the guide, as a person reads them. Is each one still in one piece after parsing?
FACTS = ["A parcel stays in its locker for 7 days.",
         "On day 5 the customer gets a reminder by SMS.",
         "On day 8 a driver takes the parcel back to the depot.",
         "If the door still sticks, lower the power of the motor to 60 percent and try again.",
         "Report the locker if it sticks 3 times in one week.",
         "A parcel between 15 and 30 kg needs two people.",
         "A lost key must be reported within 2 hours.",
         "The self-service lockers need no key."]


# ---------- writing the PDF ----------

def _tj(line):
    """One line of text as a TJ array: pieces of text, and numbers that move the pen between them.

    No space character is written. The gap between two words is a number near -278. Small numbers inside a
    word are kerning: they push two letters together or apart."""
    words = []
    for w in line.split(" "):
        w = w.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
        if len(w) > 1 and w[0] in "ATVWY":
            w = f"{w[0]})74({w[1:]}"                 # pull the next letter closer
        elif "ck" in w[1:]:
            w = w.replace("ck", "c)-15(k", 1)        # push two letters apart a little
        words.append(f"({w})")
    return "[" + "-278".join(words) + "]"


def _column(lines, x, top=TOP):
    return [(x, top - i * LINE, line) for i, line in enumerate(lines)]


def _guide_pages():
    """The lines of each page as (x, y, text), in the order the file draws them."""
    def furniture(n):
        return (LEFT, 750, HEADER), (LEFT, 40, f"Page {n} of 3")
    pages = []
    head, foot = furniture(1)
    pages.append(_column(PAGE_1_LEFT, LEFT) + _column(PAGE_1_RIGHT, RIGHT) + [head, foot])     # header drawn last
    head, foot = furniture(2)
    pages.append([head, foot] + _column(PAGE_2_RIGHT, RIGHT) + _column(PAGE_2_LEFT, LEFT))     # right column first
    head, foot = furniture(3)
    rows = [(x, TOP - (r + 1) * LINE, cell) for r, row in enumerate(TABLE) for x, cell in zip(TABLE_X, row)]
    pages.append([head, foot, (LEFT, TOP, "5. Fees for late collection")] + rows)
    return pages


def _pdf(objects):
    """Number the objects, write them out, and add the table of offsets a PDF ends with."""
    out, offsets = b"%PDF-1.4\n", []
    for number, body in enumerate(objects, start=1):
        offsets.append(len(out))
        out += b"%d 0 obj\n" % number + body + b"\nendobj\n"
    xref = len(out)
    out += b"xref\n0 %d\n0000000000 65535 f \n" % (len(objects) + 1)
    out += b"".join(b"%010d 00000 n \n" % off for off in offsets)
    return out + b"trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n" % (len(objects) + 1, xref)


def _stream(text):
    data = zlib.compress(text.encode("latin-1"), 9)
    return b"<< /Filter /FlateDecode /Length %d >>\nstream\n" % len(data) + data + b"\nendstream"


def _build_guide():
    pages = _guide_pages()
    kids = " ".join(f"{4 + 2 * i} 0 R" for i in range(len(pages)))
    objects = [b"<< /Type /Catalog /Pages 2 0 R >>",
               f"<< /Type /Pages /Kids [{kids}] /Count {len(pages)} >>".encode(),
               b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"]
    for i, lines in enumerate(pages):
        ops = "\n".join(f"BT /F1 10 Tf 1 0 0 1 {x} {y} Tm {_tj(s)} TJ ET" for x, y, s in lines)
        objects.append(f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents {5 + 2 * i} 0 R "
                       "/Resources << /Font << /F1 3 0 R >> >> >>".encode())
        objects.append(_stream(ops))
    return _pdf(objects)


GUIDE_PDF = _build_guide()


# ---------- reading it ----------

def read_object(pdf, number):
    """The bytes of one numbered object, found through the offsets at the end of the file."""
    start = int(re.search(rb"startxref\s+(\d+)", pdf).group(1))
    entry = pdf[start:].split(b"\n")[2 + number]                  # "xref", "0 n", then one line for each object
    body = pdf[int(entry[:10]):]
    size = re.search(rb"/Length (\d+)", body.split(b"stream\n", 1)[0].split(b"endobj", 1)[0])
    if size:                                                       # a stream: its length is written down
        at = body.index(b"stream\n") + 7
        return body[at:at + int(size.group(1))]
    return body.split(b"obj\n", 1)[1].split(b"\nendobj", 1)[0]


def page_bytes(pdf, page):
    """The drawing commands of a page, exactly as stored: compressed. Pages count from 1."""
    kids = re.findall(rb"(\d+) 0 R", re.search(rb"/Kids \[(.*?)\]", read_object(pdf, 2)).group(1))
    contents = re.search(rb"/Contents (\d+) 0 R", read_object(pdf, int(kids[page - 1]))).group(1)
    return read_object(pdf, int(contents))


def pieces(array):
    """'[(T)74(he)-278(depot)] TJ' -> ['T', 74, 'he', -278, 'depot']. Anything before the list is ignored."""
    out = []
    for text, number in re.findall(r"\(((?:\\.|[^\\()])*)\)|(-?\d+)", array[array.index("["):]):
        out.append(int(number) if number else re.sub(r"\\(.)", r"\1", text))
    return out


def join_pieces(parts, gap=-150):
    """The text of one line. A number below `gap` moves the pen far enough to be a space between words."""
    return "".join(p if isinstance(p, str) else (" " if p < gap else "") for p in parts)


def page_lines(pdf, page):
    """The lines of a page as (x, y, text), in the order the file draws them."""
    ops = zlib.decompress(page_bytes(pdf, page)).decode("latin-1")
    found = re.findall(r"1 0 0 1 (\d+) (\d+) Tm (\[.*?\]) TJ", ops)
    return [(int(x), int(y), join_pieces(pieces(array))) for x, y, array in found]


def page_count(pdf):
    return int(re.search(rb"/Count (\d+)", read_object(pdf, 2)).group(1))


# ---------- the lesson's own steps, working versions ----------

def top_to_bottom(lines):
    return sorted(lines, key=lambda l: (-l[1], l[0]))


def by_column(lines, gutter=306):
    left = [l for l in lines if l[0] < gutter]
    right = [l for l in lines if l[0] >= gutter]
    return top_to_bottom(left) + top_to_bottom(right)


def shape(line):
    """Where a line sits and what it looks like, with every number replaced, so 'Page 1' equals 'Page 2'."""
    x, y, text = line
    return (y, re.sub(r"\d+", "#", text))


def drop_repeats(pages, share=1.0):
    """Remove the lines whose shape is on at least `share` of the pages: headers, footers, page numbers."""
    seen = {}
    for lines in pages:
        for s in {shape(l) for l in lines}:
            seen[s] = seen.get(s, 0) + 1
    return [[l for l in lines if seen[shape(l)] < max(2, share * len(pages))] for lines in pages]


def to_text(lines):
    """Join lines into running text. A hyphen at the end of a line, before a small letter, is taken out."""
    text = ""
    for _, _, line in lines:
        if text.endswith("-") and line[:1].islower():
            text = text[:-1] + line
        else:
            text += (" " if text else "") + line
    return text


def facts_in(text):
    """Which of the eight FACTS are in the text in one piece."""
    return [f for f in FACTS if f in text]


# ---------- a font with private numbers for letters ----------

SECRET_TEXT = "The master key is in safe 4."


def _build_secret(with_map):
    code = {}
    for ch in SECRET_TEXT:                                          # numbered in order of first use, from 33
        code.setdefault(ch, 33 + len(code))
    hexed = "".join(f"{code[ch]:02X}" for ch in SECRET_TEXT)
    cmap = (f"1 begincodespacerange\n<00> <FF>\nendcodespacerange\n{len(code)} beginbfchar\n"
            + "\n".join(f"<{n:02X}> <{ord(ch):04X}>" for ch, n in code.items()) + "\nendbfchar\n")
    names = " ".join(f"/g{n}" for n in code.values())
    font = (f"<< /Type /Font /Subtype /Type1 /BaseFont /ABCDEF+Guide /Encoding << /Type /Encoding "
            f"/Differences [33 {names}] >>" + (" /ToUnicode 6 0 R" if with_map else "") + " >>")
    return _pdf([b"<< /Type /Catalog /Pages 2 0 R >>",
                 b"<< /Type /Pages /Kids [4 0 R] /Count 1 >>",
                 font.encode(),
                 b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 5 0 R "
                 b"/Resources << /Font << /F1 3 0 R >> >> >>",
                 _stream(f"BT /F1 10 Tf 1 0 0 1 72 700 Tm <{hexed}> Tj ET"),
                 _stream(cmap)])


SECRET_PDF = _build_secret(with_map=True)
SECRET_PDF_NO_MAP = _build_secret(with_map=False)


def secret_codes(pdf):
    """The numbers the page draws, one for each letter."""
    ops = zlib.decompress(page_bytes(pdf, 1)).decode("latin-1")
    return list(bytes.fromhex(re.search(r"<([0-9A-F]+)> Tj", ops).group(1)))


def letter_map(pdf):
    """The text of the font's ToUnicode table, or None when the font has none."""
    found = re.search(rb"/ToUnicode (\d+) 0 R", read_object(pdf, 3))
    return zlib.decompress(read_object(pdf, int(found.group(1)))).decode("latin-1") if found else None
