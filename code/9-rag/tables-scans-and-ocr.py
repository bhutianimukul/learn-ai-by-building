"""Getting data in 2: tables, scans, OCR and vision models. A tiny OCR that reads pixels, scored by its cells.

Run:  python tables-scans-and-ocr.py        the whole lesson, with its numbers checked

Standard library only. From code/_lib: scan_table.py, with the table, the toy scan and the toy OCR.
No vision model and no real OCR program runs here.

The steps. The lesson builds 1 to 4 in Code along, 5 to 7 in Predict and Break it, and 8 and 9 in Go deeper:
  1. the closest known letter
  2. the column of a word, by position
  3. letters right against cells right
  4. a check on form, and what it misses
  5. splitting at blanks when a cell is empty
  6. a bigger picture against a sharper scan
  7. a page tilted by one degree
  8. how many cells a person has to look at
  9. a row that carries its headers
"""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from scan_table import (COLUMNS, SPANS, TRUTH, TYPED_BY_US, box, by_spaces, enlarge, find_tilt, known_letters,
                        letters_right, read_lines, scan, straighten, words)

SIZES = ["SMALL", "MEDIUM", "LARGE", "COLD"]


def read_letter(pixels, known):
    """The known letter whose picture differs in the fewest pixels, and in how many."""
    fewest, letter = min(((pixels ^ picture).bit_count(), ch) for ch, picture in known.items())
    return letter, fewest


def column_of(start, end):
    gaps = [max(s - end, start - e, 0) for s, e in SPANS]
    return gaps.index(min(gaps))


def by_position(lines):
    table = []
    for line in lines[1:]:
        row = [""] * len(COLUMNS)
        for start, end, text in words(line):
            i = column_of(start, end)
            row[i] = f"{row[i]} {text}".strip()
        table.append(row)
    return table


def wrong_cells(table, truth=TRUTH):
    return [(want[0], name, want[i], got[i]) for want, got in zip(truth, table)
            for i, name in enumerate(COLUMNS) if got[i] != want[i]]


def cells_right(table):
    return 1 - len(wrong_cells(table)) / 20


def suspicious(table):
    found = []
    for r, row in enumerate(table):
        found += [(r, 0)] * (row[0] not in SIZES)
        found += [(r, i) for i in (1, 2, 3) if row[i] and not re.fullmatch(r"\d+\.\d\d", row[i])]
        found += [(r, 4)] * (not row[4].isdigit())
    return found


def to_review(lines, margins, limit):
    return {(TRUTH[r - 1][0], COLUMNS[column_of(start, end)]) for r in range(1, len(lines))
            for start, end, _ in words(lines[r]) if min(margins[r][start:end]) < limit}


def describe(title, columns, row):
    return f"{title}, {row[0]}: " + "; ".join(f"{n} {v or 'none'}" for n, v in zip(columns[1:], row[1:])) + "."


def main():
    poor = scan(sharpness=1, speckle=0.08)
    known = known_letters(1)
    name = [read_letter(box(poor, 3, c, 1), known) for c in range(5)]
    print("1. LARGE is read as", "".join(ch for ch, _ in name), [n for _, n in name])
    assert "".join(ch for ch, _ in name) == "LPRGE" and (known["A"] ^ known["P"]).bit_count() == 5

    clean, _ = read_lines(scan())
    assert by_position(clean) == TRUTH
    print("2. clean scan, by position: all 20 cells right")

    print("3. dirt, letters, cells:")
    seen = []
    for speckle in (0, 0.03, 0.05, 0.08):
        lines, margins = read_lines(scan(sharpness=1, speckle=speckle), 1)
        seen.append((f"{letters_right(lines):.1%}", f"{cells_right(by_position(lines)):.0%}"))
        print(f"   {speckle:.0%}", *seen[-1])
    assert seen == [("100.0%", "100%"), ("98.9%", "95%"), ("96.8%", "85%"), ("92.5%", "75%")]
    assert round(200 * (1 - 0.98 ** 5)) == 19

    table = by_position(lines)
    flagged = {table[r][i] for r, i in suspicious(table)}
    missed = [w for w in wrong_cells(table) if w[3] not in flagged]
    print("4. flagged", sorted(flagged), "missed", missed)
    assert len(wrong_cells(table)) == 5 and missed == [("LARGE", "DAY 15", "10.00", "13.00")]
    assert suspicious(TYPED_BY_US) == [] and wrong_cells(TYPED_BY_US) == [("COLD", "DAY 15", "", "16.00")]

    print("5. split at blanks:", by_spaces(clean)[3])
    assert by_spaces(clean)[3] == ["COLD", "8.00", "10", "", ""]

    bigger = by_position(read_lines(enlarge(poor, 2), 2)[0])
    sharper = by_position(read_lines(scan(sharpness=2, speckle=0.08), 2)[0])
    print("6. wrong cells: enlarged", len(wrong_cells(bigger)), " sharper scan", len(wrong_cells(sharper)))
    assert wrong_cells(bigger) == wrong_cells(table) and wrong_cells(sharper) == []

    tilted = scan(tilt=1.0)
    crooked, fixed = read_lines(tilted)[0], read_lines(straighten(tilted, find_tilt(tilted)))[0]
    print(f"7. tilted by 1 degree: {letters_right(crooked):.0%} of the letters, straightened {letters_right(fixed):.0%}")
    assert find_tilt(tilted) == 1.0 and f"{letters_right(crooked):.0%}" == "27%" and by_position(fixed) == TRUTH

    print("8. limit, cells a person looks at, mistakes seen, mistakes:")
    counts = []
    for limit in (1, 2, 3):
        asked = caught = wrong = 0
        for seed in range(1, 21):
            lines, margins = read_lines(scan(sharpness=1, speckle=0.08, seed=seed), 1)
            queue = to_review(lines, margins, limit)
            bad = {w[:2] for w in wrong_cells(by_position(lines))}
            asked, caught, wrong = asked + len(queue), caught + len(queue & bad), wrong + len(bad)
        counts.append((limit, asked, caught, wrong))
        print("  ", *counts[-1])
    assert counts == [(1, 43, 13, 42), (2, 181, 38, 42), (3, 271, 42, 42)]

    print("9.", describe("Late fees in euros", COLUMNS, TRUTH[3]))
    print("All numbers match the lesson.")


if __name__ == "__main__":
    main()
