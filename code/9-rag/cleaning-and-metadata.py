"""Getting data in 4: cleaning and metadata. One form for every text, copies out, a label on every chunk.

Run:  python cleaning-and-metadata.py          the whole lesson, with its numbers checked

Needs only the Python standard library and code/_lib/clean_docs.py. No model runs.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and the rest in Go deeper:
  1. clean: NFKC, nothing invisible, single spaces
  2. exact copies by fingerprint
  3. near-duplicates: shingles and the Jaccard index
  4. chunks with source, section, date and audience, and a report of empty fields
  5. dropping near-duplicates in the wrong order
  6. a date with two readings
  7. what NFKC breaks
  8. MinHash signatures, and the chance to meet in a bucket
"""
import hashlib
import sys
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from clean_docs import DOCS, clean, drop_exact, jaccard, make_chunks, missing_fields, read_date, shingles


def section(title):
    print(f"\n--- {title}")


def drop_near(docs, limit):
    kept = []
    for doc in docs:
        if all(jaccard(shingles(doc["text"]), shingles(k["text"])) < limit for k in kept):
            kept.append(doc)
    return kept


def digest(i, piece):
    return hashlib.sha256(f"{i}|{piece}".encode()).hexdigest()


def signature(pieces, size=64):
    return [min(digest(i, piece) for piece in pieces) for i in range(size)]


def estimate(a, b):
    return sum(x == y for x, y in zip(a, b)) / len(a)


def chance(s, bands, rows):
    return 1 - (1 - s ** rows) ** bands


def main():
    texts = {doc["id"]: doc["text"] for doc in DOCS}

    section("1. clean")
    pdf = texts["returns-pdf"]
    print(ascii(pdf[118:186]), "\n", ascii(clean(pdf)[118:182]))
    assert "confirmed" not in pdf and "receipt" not in pdf
    assert "confirmed" in clean(pdf) and "receipt" in clean(pdf)

    section("2. exact copies")
    unique = drop_exact(DOCS)
    print([(doc["id"], doc["also_at"]) for doc in unique])
    assert len(set(texts.values())) == 6 and len(unique) == 5
    assert unique[0]["also_at"] == ["https://brindle.example/help/returns?utm_source=newsletter"]

    section("3. near-duplicates")
    sets = {name: shingles(text) for name, text in texts.items()}
    web, copy, old = (sets[name] for name in ("returns-web", "returns-pdf", "returns-2025"))
    print(f"PDF {len(web & copy)} of {len(web | copy)}, wiki of 2025 {len(web & old)} of {len(web | old)}")
    assert (len(web & copy), len(web | copy)) == (50, 80) and (len(web & old), len(web | old)) == (58, 70)
    assert jaccard(web, sets["returns-news"]) == 1 and round(jaccard(copy, old), 2) == 0.51

    section("4. chunks with labels")
    chunks = [chunk for doc in unique for chunk in make_chunks(doc)]
    print(len(chunks), chunks[0], "\nincomplete:", missing_fields(chunks))
    assert len(chunks) == 10 and missing_fields(chunks) == {"prices#0": ["updated"], "prices#1": ["updated"]}

    section("5. which copy stays")
    orders = {"wiki first": sorted(DOCS, key=lambda doc: doc["id"] != "returns-2025"),
              "newest first": sorted(DOCS, key=lambda doc: read_date(doc["text"]) or "", reverse=True)}
    knows = {}
    for name, docs in orders.items():
        for limit in (0.5, 0.6, 0.8, 0.9):
            kept = drop_near(docs, limit)
            knows[name, limit] = (len(kept), [d for d in (14, 30) if any(f"within {d} days" in clean(doc["text"]) for doc in kept)])
    print(knows)
    assert knows["wiki first", 0.5] == (3, [14])
    assert all(14 in knows["wiki first", limit][1] for limit in (0.5, 0.6, 0.8, 0.9))
    assert all(knows["newest first", limit][1] == [30] for limit in (0.5, 0.6, 0.8))
    assert knows["newest first", 0.9][1] == [14, 30]

    section("6. 03/04/2026")
    readings = [datetime.strptime("03/04/2026", pattern).date().isoformat() for pattern in ("%d/%m/%Y", "%m/%d/%Y")]
    print(readings, "against 2026-03-20. read_date:", read_date("Updated: 03/04/2026"))
    assert readings == ["2026-04-03", "2026-03-04"] and readings[0] > "2026-03-20" > readings[1]
    assert read_date("Updated: 03/04/2026") is None and read_date("Updated: 25/04/2026") is None

    section("7. what NFKC breaks")
    for text in ("20 m\u00b2", "10\u2076 parcels", "1\u00bd hours", "\u201cquote\u201d", "9\u201317"):
        print(f"{text!r} -> {clean(text)!r}")
    assert clean("10\u2076 parcels") == "106 parcels" and clean("\u201cquote\u201d") == "\u201cquote\u201d"

    section("8. MinHash and buckets")
    table = {name: [round(100 * estimate(signature(web, n), signature(sets[name], n))) for n in (16, 64, 256)]
             for name in ("returns-news", "returns-pdf", "returns-2025", "opening")}
    print(table)
    assert table == {"returns-news": [100] * 3, "returns-pdf": [81, 81, 68], "returns-2025": [75, 83, 83], "opening": [0] * 3}
    meet = {s: [round(100 * chance(s, b, r)) for b, r in ((16, 4), (8, 8), (32, 2))] for s in (0.2, 0.6, 0.8)}
    print(meet, "pairs of 6, 1,000 and 1,000,000:", [n * (n - 1) // 2 for n in (6, 1000, 10**6)])
    assert meet[0.2][0] == 3 and meet[0.6][:2] == [89, 13] and meet[0.8][0] == 100
    print("\nAll numbers of the lesson are right.")


if __name__ == "__main__":
    main()
