# Supplied for the lesson "Better RAG 8: multimodal documents" (9-rag/multimodal-documents).
#
#   1. NINE PAGES WE MADE, from a guide of the invented company Brindle Lockers. A page is a picture: rows of 0
#      (paper) and 1 (ink). It is a grid of 6 lines and 4 patches in a line. Some patches hold a drawing.
#   2. TWO WAYS TO SEARCH THEM.
#        text:   the toy OCR of the lesson on scans reads the letters, then BM25 searches the words
#        image:  each patch becomes a vector of its pixels, and nobody reads any letter
#   3. FOURTEEN QUESTIONS WE WROTE, with the page that answers each.
#
# NO MODEL RUNS HERE. In ColPali a trained model makes the vectors. Our `encode` only compares pixels, and
# SKETCHES, the short list of what a few words look like, was drawn by hand. What is the same is the search:
# one vector for each patch, one for each word of the question, and the score called MaxSim.
#
# Standard library only. Uses scan_table.py and bm25.py from this folder.
import math

try:
    GLYPHS, build_index                         # in a cell, scan_table and bm25 are already loaded
except NameError:
    from bm25 import build_index, search
    from scan_table import BOX_H, BOX_W, _randoms, box, closest, known_letters, scan

CELL = 8                              # letters in one patch
COLS, ROWS = 4, 6                     # patches in a line, lines on a page
PATCH_W, PATCH_H = CELL * BOX_W, BOX_H          # 48 x 8 pixels


# ---------- the drawings ----------

def bars(heights):
    """A small bar chart, 48 pixels wide and 8 high."""
    return [[1 if x % 8 < 6 and heights[x // 8] >= 8 - y else 0 for x in range(PATCH_W)] for y in range(PATCH_H)]


def art(text):
    rows = [r.ljust(PATCH_W, ".") for r in text.split()]
    return [[1 if c == "#" else 0 for c in r] for r in rows]


KEY = art("""
...######.......................................
..##....##......................................
.##......##.....................................
.##......################################.......
.##......################################.......
..##....##....................##..##..##........
...######.....................##..##..##........
................................................""")
LORRY = art("""
.############################...................
.############################.########..........
.############################.##....###.........
.############################.##.....###........
.############################.##########........
.############################.##########........
....####............####........####............
....####............####........####............""")
DRAWINGS = {"[UP]": bars([2, 2, 4, 5, 7, 8]), "[DOWN]": bars([8, 6, 6, 4, 2, 1]),
            "[KEY]": KEY, "[LORRY]": LORRY}

# What a few words LOOK like. A trained model learns this from many pages. We drew four by hand.
SKETCHES = {"rising": bars([1, 3, 4, 6, 6, 8]), "falling": bars([8, 7, 5, 4, 3, 1]), "key": KEY, "lorry": LORRY}

# ---------- the pages ----------

PAGES = {
    "p1": [["FEES", "FOR", "LATE", "PARCELS"], ["SMALL", "LOCKER", "2.00"], ["LARGE", "LOCKER", "5.00"],
           ["COLD", "LOCKER", "8.00"], ["PAY", "AT", "THE", "DEPOT"], []],
    "p2": [["LATE", "PARCELS", "NORTH"], ["[UP]"], ["JAN", "TO", "JUNE"], [], [], []],
    "p3": [["LATE", "PARCELS", "SOUTH"], ["[DOWN]"], ["JAN", "TO", "JUNE"], [], [], []],
    "p4": [["DOOR", "STICKS"], ["CLEAN", "THE", "HINGE"], ["THEN", "SET", "MOTOR", "TO 60"],
           ["CODE", "E17"], [], []],
    "p5": [["LOST", "KEYS"], ["REPORT", "IN", "2", "HOURS"], ["NO", "COPIES"], [], [], []],
    "p6": [["MOTOR", "BOX"], ["OPENS", "BY", "[KEY]"], ["TURN", "LEFT", "2", "TIMES"], [], [], []],
    "p7": [["MAINS", "CUT"], ["BATTERY", "LASTS", "6", "HOURS"], ["CODE", "E11"], [], [], []],
    "p8": [["DAMAGED", "PARCELS"], ["PHOTO", "FIRST"], ["THEN", "[LORRY]", "TO", "DEPOT"], [], [], []],
    # Running text: these words do not start at the edge of a patch.
    "p9": ["THE DEPOT IS OPEN FROM 8 TO 18", "ON SUNDAY IT IS CLOSED", "RING THE BELL AT THE SIDE GATE", [], [], []],
}

QUESTIONS = [
    ("q1", "What is the fee for a cold locker?", "p1"),
    ("q2", "What does a large locker cost?", "p1"),
    ("q3", "Where are late parcels rising?", "p2"),
    ("q4", "Where are late parcels falling?", "p3"),
    ("q5", "What do I clean when a door sticks?", "p4"),
    ("q6", "What does code E17 mean?", "p4"),
    ("q7", "Who do I report lost keys to?", "p5"),
    ("q8", "Which key opens the motor box?", "p6"),
    ("q9", "How long does the battery last?", "p7"),
    ("q10", "What does code E11 mean?", "p7"),
    ("q11", "Do damaged parcels need a photo?", "p8"),
    ("q12", "What goes away by lorry?", "p8"),
    ("q13", "When is the depot open?", "p9"),
    ("q14", "Is the depot closed on Sunday?", "p9"),
]


def page_picture(name, speckle=0.0, seed=1):
    """The page as rows of 0 and 1. `speckle` is the share of pixels that flip."""
    lines = PAGES[name]
    text = [line if isinstance(line, str) else "".join(("" if c in DRAWINGS else c).ljust(CELL) for c in line)
            for line in lines]
    picture = scan([line.ljust(CELL * COLS) for line in text], sharpness=1)
    for r, line in enumerate(lines):
        for c, word in enumerate(line if isinstance(line, list) else []):
            for y, row in enumerate(DRAWINGS.get(word, [])):
                picture[r * PATCH_H + y][c * PATCH_W:(c + 1) * PATCH_W] = row
    if speckle:
        rnd = _randoms(seed * 100 + int(name[1:]))           # each page gets its own dirt
        for row in picture:
            for x in range(len(row)):
                if next(rnd) < speckle:
                    row[x] = 1 - row[x]
    return picture


# ---------- way 1: OCR, then text ----------

_KNOWN = known_letters(1)


def ocr(picture):
    """What the toy OCR reads. It takes the closest letter for every box, also where a drawing stands."""
    return "\n".join("".join(closest(box(picture, r, c, 1), _KNOWN)[0] for c in range(CELL * COLS)).rstrip()
                     for r in range(ROWS))


# ---------- way 2: vectors of patches ----------

def cut(picture):
    """The 24 patches of a page, line by line. Each is a list of 384 pixels."""
    return [[p for row in picture[r * PATCH_H:(r + 1) * PATCH_H] for p in row[c * PATCH_W:(c + 1) * PATCH_W]]
            for r in range(ROWS) for c in range(COLS)]


def encode(pixels):
    """A vector of length 1. The average is taken off first, so that empty paper counts for nothing."""
    mean = sum(pixels) / len(pixels)
    v = [p - mean for p in pixels]
    size = math.sqrt(sum(x * x for x in v))
    return [x / size for x in v] if size else v


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


# Left out of a question, for both ways. We wrote the list for these questions.
SMALL_WORDS =set("a an and are at by do does for how i is it long me need of the to what when where which who with "
                  "mean goes away cost".split())


def question_words(question):
    return [w for w in question.lower().strip("?").split() if w not in SMALL_WORDS]


def encode_word(word):
    """One vector for a word of the question: how it looks when printed, plus its sketch if we drew one."""
    printed = encode([p for row in scan([word.upper().ljust(CELL)[:CELL]], sharpness=1) for p in row])
    if word not in SKETCHES:
        return printed
    sketch = encode([p for row in SKETCHES[word] for p in row])
    both = [a + b for a, b in zip(printed, sketch)]
    size = math.sqrt(dot(both, both))
    return [x / size for x in both]


def encode_question(question):
    return [encode_word(w) for w in question_words(question)]


def maxsim(question_vectors, page_vectors):
    """For each word of the question, its best patch. The score of the page is the sum."""
    return sum(max(dot(q, p) for p in page_vectors) for q in question_vectors)


# ---------- both ways over all pages ----------

def scan_all(speckle=0.0, seed=1):
    return {name: page_picture(name, speckle, seed) for name in PAGES}


def text_index(pictures):
    return build_index({name: ocr(picture) for name, picture in pictures.items()})


def image_index(pictures):
    return {name: [encode(p) for p in cut(picture)] for name, picture in pictures.items()}


def search_text(question, index):
    """[(page, score)], best first. Pages without any of the words are not in the list."""
    return search(" ".join(question_words(question)), index)


def search_images(question, index, score=maxsim):
    vectors = encode_question(question)
    return sorted(((name, score(vectors, page)) for name, page in index.items()), key=lambda x: (-x[1], x[0]))


def first_hits(find, questions=QUESTIONS):
    """The ids of the questions whose right page comes first. `find` takes a question and returns a ranking.
    A tie for the first place is not a hit: the search could not tell the pages apart."""
    hits = []
    for qid, question, page in questions:
        ranking = find(question)
        if ranking and ranking[0][0] == page and (len(ranking) == 1 or ranking[0][1] - ranking[1][1] > 1e-9):
            hits.append(qid)
    return hits
