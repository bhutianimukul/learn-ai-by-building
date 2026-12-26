"""Six small documents of an invented company, and the steps between "text extracted" and "chunk stored".

We wrote the documents for the lesson "Getting data in 4: cleaning and metadata". They look as if they came from a
website, a newsletter link, a PDF and a wiki. widgets/cleaning-and-metadata.js reads DOCS and ports clean, shingles
and jaccard. If you change them here, change the port too.
"""
import hashlib
import json
import re
import unicodedata

# "\u00a0" is a no-break space, "\u200b" a zero-width space, "\u00ad" a soft hyphen, "\ufb01" and "\ufb02" the letters fi and fl in one sign.
DOCS = json.loads(r"""[
{"id": "returns-web", "source": "https://brindle.example/help/returns", "audience": "public",
 "text": "# Return a parcel\nUpdated: 12 March 2026\n## What it costs\nThe shop pays for a return within 30 days. After that, a return costs 4 euros. Keep the receipt until the shop has confirmed the parcel.\n## How it works\nThe shop gives you a code of six digits. Enter the code on the screen, and an empty door opens. Put the parcel in, and close the door until it clicks."},
{"id": "returns-news", "source": "https://brindle.example/help/returns?utm_source=newsletter", "audience": "public",
 "text": "# Return a parcel\nUpdated: 12 March 2026\n## What it costs\nThe shop pays for a return within 30\u00a0days.  After that, a return costs 4\u00a0euros. Keep the receipt until the shop has confirmed the parcel. \n## How it works\nThe shop gives you a code of six digits. Enter the code on the screen, and an\u200b empty door opens. Put the parcel in, and close the door until it clicks."},
{"id": "returns-pdf", "source": "leaflet-7.pdf", "audience": "public",
 "text": "# Return a parcel\nUpdated: 12 March 2026\n## What it costs\nThe shop pays for a return within 30 days. After that, a return costs 4 euros. Keep the re\u00adceipt until the shop has con\ufb01rmed the parcel.\n## How it works\nYou get a code of six digits from the shop. Type it in, and an empty door opens. Put the parcel in, and close the door until it clicks. This lea\ufb02et is free."},
{"id": "returns-2025", "source": "wiki/returns-old", "audience": "staff",
 "text": "# Return a parcel\nUpdated: 3 February 2025\n## What it costs\nThe shop pays for a return within 14 days. After that, a return costs 3 euros. Keep the receipt until the shop has confirmed the parcel.\n## How it works\nThe shop gives you a code of six digits. Enter the code on the screen, and an empty door opens. Put the parcel in, and close the door until it clicks."},
{"id": "opening", "source": "https://brindle.example/help/opening", "audience": "public",
 "text": "# Opening hours\nUpdated: 2026-01-20\n## Outdoors\nLockers outdoors are open day and night, also on public holidays.\n## In stations\nLockers inside a station close with the station, usually at midnight. The screen shows the time."},
{"id": "prices", "source": "https://brindle.example/prices", "audience": "public",
 "text": "# Prices\n## Small and large doors\nThe first 3 days are free. After that, a small door costs 2 euros a day and a large door 5 euros a day.\n## Long stays\nWe keep a parcel for 14 days at most, and then it goes back to the sender."}
]""")

INVISIBLE = re.compile("[\u00ad\u200b\u200c\u200d\u2060\ufeff]")
MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"]


def clean(text):
    """One way to write each sign, nothing invisible, single spaces. Line breaks stay: headings depend on them."""
    text = unicodedata.normalize("NFKC", text)
    text = INVISIBLE.sub("", text)
    lines = (" ".join(line.split()) for line in text.split("\n"))
    return "\n".join(line for line in lines if line)


def fingerprint(text):
    return hashlib.sha256(clean(text).lower().encode()).hexdigest()[:12]


def drop_exact(docs):
    """Keeps the first of each group of equal texts. The kept one remembers where the others were."""
    kept = {}
    for doc in docs:
        key = fingerprint(doc["text"])
        if key in kept:
            kept[key]["also_at"].append(doc["source"])
        else:
            kept[key] = {**doc, "text": clean(doc["text"]), "also_at": []}
    return list(kept.values())


def body(text):
    """The text without heading marks and without the line with the date."""
    lines = [line for line in clean(text).split("\n") if not line.startswith("Updated:")]
    return "\n".join(line.lstrip("# ") for line in lines)


def shingles(text, n=3):
    """Every run of n words, as a set."""
    words = re.findall(r"[a-z0-9]+", body(text).lower())
    return {" ".join(words[i:i + n]) for i in range(len(words) - n + 1)}


def jaccard(a, b):
    return len(a & b) / len(a | b) if a | b else 1.0


def read_date(text):
    """The date on the line "Updated: ...", as 2026-03-12, or None. A date such as 03/04/2026 is None too: it has two readings."""
    line = re.search(r"^Updated: (.+)$", text, re.M)
    if not line:
        return None
    if m := re.fullmatch(r"(\d{4})-(\d\d)-(\d\d)", line[1]):
        return m[0]
    if (m := re.fullmatch(r"(\d{1,2}) ([A-Za-z]+) (\d{4})", line[1])) and m[2].lower() in MONTHS:
        return f"{m[3]}-{MONTHS.index(m[2].lower()) + 1:02}-{int(m[1]):02}"
    return None


def make_chunks(doc):
    """One chunk per section. Each one carries what the document knew."""
    text = clean(doc["text"])
    title, section, chunks = "", "", []
    for line in text.split("\n"):
        if line.startswith("## "):
            section = line[3:]
        elif line.startswith("# "):
            title = line[2:]
        elif not line.startswith("Updated:"):
            chunks.append({"id": f"{doc['id']}#{len(chunks)}", "text": line, "source": doc["source"],
                           "section": f"{title} > {section}", "updated": read_date(text), "audience": doc["audience"]})
    return chunks


NEEDED = ("source", "section", "updated", "audience")


def missing_fields(chunks):
    """{chunk id: [names of fields that are empty]}, only for chunks that lack something."""
    report = {c["id"]: [name for name in NEEDED if not c.get(name)] for c in chunks}
    return {chunk_id: names for chunk_id, names in report.items() if names}
