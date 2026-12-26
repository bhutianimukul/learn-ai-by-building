"""Better RAG 8: multimodal documents. Search the pictures of pages, and compare with OCR, then text.

Run:  python multimodal-documents.py          the whole lesson, with its numbers checked

Needs only the Python standard library and code/_lib. No model runs. In ColPali a trained model makes the vectors.
Here `encode` compares pixels and four words have a sketch drawn by hand. The search over them, MaxSim, is the same.

  1. a patch becomes a vector
  2. MaxSim: for each word its best patch, then the sum
  3. OCR and text against page images, on clean and on dirty pages
  4. one vector for each page
  5. a code that is on no page
  6. both lists together
  7. what the vectors weigh
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from page_pictures import (PAGES, QUESTIONS, cut, dot, encode, encode_question, encode_word, first_hits, image_index,
                           maxsim, ocr, scan_all, search_images, search_text, text_index)


def section(title):
    print(f"\n--- {title}")


clean = scan_all()
texts, images = text_index(clean), image_index(clean)

section("1. a patch becomes a vector")
patches = cut(clean["p2"])
print(len(patches), "patches of", len(patches[0]), "pixels")
for word in ("late", "rising", "lorry"):
    print(f"{word:7}", " ".join(f"{dot(encode_word(word), encode(p)):5.2f}" for p in patches[:5]))
print(ocr(clean["p2"]).strip())
assert (len(patches), len(patches[0])) == (24, 384)
assert abs(dot(encode_word("late"), encode(patches[0])) - 1) < 1e-9
assert round(dot(encode_word("rising"), encode(patches[4])), 2) == 0.57

section("2. MaxSim")
question = "Where are late parcels rising?"
by_image, by_text = search_images(question, images), search_text(question, texts)
print("images:", [(n, round(s, 2)) for n, s in by_image[:3]])
print("text:  ", [(n, round(s, 2)) for n, s in by_text[:3]])
assert [(n, round(s, 2)) for n, s in by_image[:3]] == [("p2", 2.57), ("p3", 2.25), ("p1", 2.18)]
assert by_text[0][1] == by_text[1][1]                      # the text cannot tell p2 from p3

section("3. fourteen questions")
everything = {q[0] for q in QUESTIONS}
for speckle, want_text, want_image in ((0, 11, 12), (0.08, 11, 12)):
    pages = scan_all(speckle)
    t, i = text_index(pages), image_index(pages)
    a, b = first_hits(lambda q: search_text(q, t)), first_hits(lambda q: search_images(q, i))
    print(f"dirt {speckle:.0%}: text {len(a)}, missed {sorted(everything - set(a))}; images {len(b)}, missed {sorted(everything - set(b))}")
    assert (len(a), len(b)) == (want_text, want_image)

section("4. one vector for each page")


def average(vectors):
    mean = [sum(column) / len(vectors) for column in zip(*vectors)]
    size = math.sqrt(dot(mean, mean))
    return [x / size for x in mean]


one_vector = lambda question, page: dot(average(question), average(page))
pooled = {}
for speckle in (0, 0.08):
    i = image_index(scan_all(speckle))
    pooled[speckle] = len(first_hits(lambda q: search_images(q, i, one_vector)))
print(pooled)
assert pooled == {0: 11, 0.08: 2}

section("5. a code that is on no page")
missing = "What does code E19 mean?"
print("images:", [(n, round(s, 2)) for n, s in search_images(missing, images)[:3]])
print("E19 against E17 and E11:", round(dot(encode_word("e19"), encode_word("e17")), 2), round(dot(encode_word("e19"), encode_word("e11")), 2))
assert [(n, round(s, 2)) for n, s in search_images(missing, images)[:2]] == [("p4", 1.81), ("p7", 1.77)]
assert not any("E19" in ocr(p) for p in clean.values())
assert round(dot(encode_word("e19"), encode_word("e17")), 2) == 0.81

section("6. both lists together")


def scaled(ranking):
    if not ranking:
        return {}
    low, high = min(s for _, s in ranking), max(s for _, s in ranking)
    return {n: (s - low) / (high - low) if high > low else 1.0 for n, s in ranking}


def fuse(one, two, share=0.5):
    a, b = scaled(one), scaled(two)
    total = {n: share * a.get(n, 0) + (1 - share) * b.get(n, 0) for n in {*a, *b}}
    return sorted(total.items(), key=lambda x: (-x[1], x[0]))


for speckle, seed, want in ((0, 1, 13), (0.08, 1, 13), (0.08, 2, 13), (0.08, 3, 11)):
    pages = scan_all(speckle, seed)
    t, i = text_index(pages), image_index(pages)
    ways = [len(first_hits(f)) for f in (lambda q: search_text(q, t), lambda q: search_images(q, i),
                                         lambda q: fuse(search_text(q, t), search_images(q, i)))]
    print(f"dirt {speckle:.0%}, scan {seed}: text, images, both =", ways)
    assert ways[2] == want

section("7. what the vectors weigh")
kept = {n: [p for p in page if any(p)] for n, page in images.items()}
signs = {n: [[1 / math.sqrt(384) if x > 0 else -1 / math.sqrt(384) for x in p] for p in page] for n, page in kept.items()}
count, left = sum(map(len, images.values())), sum(map(len, kept.values()))
print(f"all: {count} vectors, {count * 384 * 4:,} bytes. Without empty paper: {left}, {left * 384 * 4:,}. One bit a number: {left * 384 // 8:,}")
print("hits:", len(first_hits(lambda q: search_images(q, kept))), len(first_hits(lambda q: search_images(q, signs))))
assert (count, left) == (216, 86)
assert len(first_hits(lambda q: search_images(q, signs))) == 12
page = 1030 * 128 * 2                                      # ColPali: 1,030 vectors, 128 numbers, 2 bytes each
print(f"a ColPali page: {page:,} bytes = {page / 1024} KB. A million pages: {page * 1e6 / 1e9:.0f} GB, as single bits {page * 1e6 / 16 / 1e9:.1f} GB")
assert page / 1024 == 257.5
assert maxsim(encode_question("lorry"), images["p8"]) > 0.7 and len(PAGES) == 9
print("\nAll numbers of the lesson are confirmed.")
