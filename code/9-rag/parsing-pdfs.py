"""Getting data in 1: PDFs. A small PDF reader from nothing, scored by the facts that survive.

Run:  python parsing-pdfs.py        the whole lesson, with its numbers checked

Standard library only. From code/_lib: paper_page.py, which builds the PDF and finds the commands of a page.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 and 8 in Go deeper:
  1. from pen moves to words
  2. lines in reading order
  3. remove headers and page numbers
  4. join the lines, and count the facts
  5. the column rule on a table
  6. a font with private numbers for its letters
  7. find the gutter
  8. decode with the font's own table
"""
import re
import sys
import zlib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from paper_page import (FACTS, GUIDE_PDF, SECRET_PDF, SECRET_PDF_NO_MAP, SECRET_TEXT, facts_in, letter_map, page_bytes,
                        pieces, secret_codes)


def join_pieces(parts, gap=-150):
    return "".join(p if isinstance(p, str) else (" " if p < gap else "") for p in parts)


def page_lines(pdf, page):
    """The lines of a page as (x, y, text), in the order the file draws them."""
    lines = []
    for command in zlib.decompress(page_bytes(pdf, page)).decode("latin-1").split("\n"):
        x, y = re.search(r"1 0 0 1 (\d+) (\d+) Tm", command).groups()
        lines.append((int(x), int(y), join_pieces(pieces(command))))
    return lines


def down(lines):
    return sorted(lines, key=lambda l: (-l[1], l[0]))


def by_column(lines, gutter=306):
    return down(l for l in lines if l[0] < gutter) + down(l for l in lines if l[0] >= gutter)


def shape(line):
    return line[1], re.sub(r"\d+", "#", line[2])


def drop_repeats(pages):
    seen = {}
    for lines in pages:
        for s in {shape(l) for l in lines}:
            seen[s] = seen.get(s, 0) + 1
    return [[l for l in lines if seen[shape(l)] < len(pages)] for lines in pages]


def to_text(lines):
    text = ""
    for _, _, line in lines:
        text = text[:-1] + line if text.endswith("-") and line[:1].islower() else f"{text} {line}"
    return text.strip()


def share_of_letters(text):
    return sum(ch.isalnum() for ch in text) / len(text)


def find_gutter(lines):
    spans = sorted((x, x + 5 * len(text)) for x, _, text in lines)
    widest, middle, reach = 0, None, spans[0][1]
    for start, end in spans[1:]:
        if start - reach > widest:
            widest, middle = start - reach, (reach + start) / 2
        reach = max(reach, end)
    return middle


def decode(codes, table):
    letters = {int(a, 16): chr(int(b, 16)) for a, b in re.findall(r"<(\w\w)> <(\w{4})>", table)}
    return "".join(letters.get(c, "\ufffd") for c in codes)


def main():
    pages = [page_lines(GUIDE_PDF, n) for n in (1, 2, 3)]
    print("1. first line of page 1:", pages[0][0])
    assert pages[0][1][2] == "A parcel stays in its locker for 7 days."

    clean = drop_repeats(pages)
    print("3. lines before and after:", [len(p) for p in pages], [len(p) for p in clean])
    assert [len(p) for p in pages] == [13, 13, 19] and [len(p) for p in clean] == [11, 11, 17]

    print("4. facts in one piece:")
    ways = {"as drawn": pages, "top to bottom": [down(p) for p in pages],
            "by column": [by_column(p) for p in pages], "by column, cleaned": [by_column(p) for p in clean]}
    score = {}
    for name, way in ways.items():
        text = to_text([l for p in way for l in p])
        score[name] = len(facts_in(text))
        print(f"   {name:20} {score[name]} of {len(FACTS)}")
    assert list(score.values()) == [6, 1, 6, 7]
    assert "selfservice" in text and "A lost key cel between" in to_text(down(pages[1]))

    print("5. the table by column:", to_text(by_column(clean[2])))
    assert "Medium 3.50 7.00 10.50" not in to_text(by_column(clean[2]))
    assert "Medium 3.50 7.00 10.50" in to_text(down(clean[2]))

    got = "".join(map(chr, secret_codes(SECRET_PDF_NO_MAP)))
    print("6. private letters:", got, f"{share_of_letters(got):.0%}")
    assert len(got) == 28 and sum(a == b for a, b in zip(got, SECRET_TEXT)) == 0
    assert f"{share_of_letters(got):.0%}" == "4%"
    assert [f"{share_of_letters(to_text(by_column(p))):.0%}" for p in pages] == ["77%", "77%", "74%"]

    print("7. gutters:", [find_gutter(p) for p in clean])
    assert [find_gutter(p) for p in clean] == [298.0, 295.5, 277.5]
    assert letter_map(SECRET_PDF_NO_MAP) is None
    print("8. decoded:", decode(secret_codes(SECRET_PDF), letter_map(SECRET_PDF)))
    assert decode(secret_codes(SECRET_PDF), letter_map(SECRET_PDF)) == SECRET_TEXT
    print("All numbers match the lesson.")


if __name__ == "__main__":
    main()
