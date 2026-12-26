---
id: 9-rag/cleaning-and-metadata
title: Getting data in 4: cleaning and metadata
build: The last step before the index. Make equal texts equal, drop copies without dropping the newest version, and give every chunk its source, section, date and audience.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["python-comprehensions", "bytes-and-unicode"]
widget: cleaning-and-metadata
sources:
  - Chip Huyen, AI Engineering (O'Reilly, 2025), table of contents, chapter 8, Data Processing | https://github.com/chiphuyen/aie-book/blob/main/ToC.md | opened 2026-12-26
  - Unicode Standard Annex 15, Unicode Normalization Forms | https://unicode.org/reports/tr15/ | opened 2026-12-26
  - Lee et al., Deduplicating Training Data Makes Language Models Better | https://arxiv.org/abs/2107.06499 | 2022
  - Trafilatura documentation, Deduplication | https://trafilatura.readthedocs.io/en/latest/deduplication.html | opened 2026-12-26
  - Google, What is URL canonicalization | https://developers.google.com/search/docs/crawling-indexing/canonicalization | opened 2026-12-26
---

Your documents have become text. They came as [PDFs](#/l/9-rag/parsing-pdfs), [scans](#/l/9-rag/tables-scans-and-ocr) and [web pages](#/l/9-rag/web-pages), and now they lie in one pile. The same text is in it three times, with small differences that nobody can see. An old version lies next to the new one. And a bare piece of text does not say where it came from. You fix all of that here, once, before anything is embedded.

### What runs on this page

- **Six short documents** of the invented company Brindle Lockers. Four of them are about returning a parcel: the web page, the same page behind a newsletter link, a PDF leaflet, and a wiki page of 2025. The other two are about opening hours and about prices.
- **All code is plain Python.** No model runs, and nothing is downloaded.

## Predict

The web page and the PDF leaflet both say: "Keep the receipt until the shop has confirmed the parcel." On the screen the two sentences look the same. Someone searches the PDF text for the word `confirmed`.

<predict-q id="p-word" kind="choice">

What does Python say to `"confirmed" in pdf_text`?

- True
- <span data-correct>False</span>
- An error about the encoding

<div slot="reveal">

**False.** The PDF stores "fi" as one sign, ﬁ, in which the two letters are drawn together. So the word in the file is con·ﬁ·rmed, with 8 signs instead of 9. "receipt" is not found either: a soft hyphen sits inside it, an invisible mark that says "you may break the line here".

The words are there for a human reader and missing for a keyword search. Nothing reports it.

</div>
</predict-q>

## Play

Two documents, side by side. Red marks are signs you would not see, and underlined words are missing in the other text. Three things to try:

1. Compare the **web page** with the **newsletter link**. What does cleaning change?
2. Now compare the web page with the **PDF leaflet**, and then with the **wiki of 2025**. Which of the two is more similar to it?
3. Look for a limit that calls the PDF a near-duplicate and the wiki page a different document.

<twin-lab id="twins"></twin-lab>

The player compares the two you chose, step by step.

<flow-player flow="two-copies-compared" input-from="#twins" title="Two documents, compared"></flow-player>

## The idea

Three jobs, in this order.

**1. Clean.** Bring every text into one form: one way to write each sign, nothing invisible, single spaces. For the signs there is a standard. Unicode defines "normalization forms", and the one called **NFKC** replaces special versions of a sign by the plain one: ﬁ becomes fi, and a no-break space becomes a space.

**2. Remove copies.** [Equal texts have equal hashes](#/l/9-rag/keeping-an-index-in-sync), so exact copies are easy to find once the texts are clean. A copy with a changed sentence is a [[near-duplicate]], and it needs a measure of "nearly the same".

Why bother? A search returns the best five chunks. If three of them are copies of one text, your model gets three places' worth of nothing new.

**3. Attach metadata.** A chunk is torn out of its document. Everything the document knew must travel with it: source, section, date, and who may read it. You can filter by those fields, cite them, and find the chunk again. Later is too late, because a chunk of 25 words does not say which page it comes from.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 230" role="img" aria-label="Clean, then remove copies, then cut into chunks, each with a label: source, section, date, audience.">
  <text x="14" y="30" font-size="20">clean</text>
  <path class="ink" d="M36 40 L36 62 M29 53 L36 64 L43 53"/>
  <text x="14" y="86" font-size="20">remove copies</text>
  <path class="ink" d="M36 96 L36 118 M29 109 L36 120 L43 109"/>
  <text x="14" y="142" font-size="20">cut, and label each piece</text>
  <path class="ink hl" d="M12 151 Q110 157 220 150"/>
  <text x="30" y="178" font-size="16" class="soft">source · section</text>
  <text x="30" y="200" font-size="16" class="soft">date · who may read it</text>
</svg>
</figure>

It is the same as with parcels in a depot: the label goes on before the parcel leaves the counter. The comparison stops at one point. A parcel without a label is noticed at once. A chunk without a date looks fine and is wrong quietly.

<predict-q id="p-first" kind="choice">

Why clean before you look for copies, and not after?

- Cleaning is slower, so do it once
- <span data-correct>Two copies with one invisible difference have different hashes</span>
- Copies cannot be cleaned

<div slot="reveal">

**Different hashes.** One no-break space, and the fingerprint is another one. A hash knows "equal" and "not equal", nothing between. So make equal things equal first.

</div>
</predict-q>

## Code along

Four steps. Replace each `____` and press **Run**. Already loaded: `DOCS`, a list of `{"id", "source", "audience", "text"}`.

### Step 1: one form for every text

<py-cell id="s1-clean" title="Step 1 · what you cannot see" uses="clean_docs">
<script type="text/x-python" data-part="starter">
INVISIBLE = re.compile("[\u00ad\u200b\u200c\u200d\u2060\ufeff]")      # soft hyphen, zero-width space and relatives

def clean(text):
    text = unicodedata.normalize(____, text)       # the form that turns the single sign for fi into two letters
    text = INVISIBLE.sub(____, text)               # replace each invisible sign by nothing
    lines = (____ for line in text.split("\n"))    # single spaces inside each line
    return "\n".join(line for line in lines if line)       # the line breaks stay: headings depend on them

pdf = DOCS[2]["text"]
print(ascii(pdf[118:186]))                         # ascii() shows every unusual sign as a code
print(ascii(clean(pdf)[118:182]))
print("confirmed" in pdf, "->", "confirmed" in clean(pdf))
</script>
<script type="text/x-python" data-part="solution">
INVISIBLE = re.compile("[\u00ad\u200b\u200c\u200d\u2060\ufeff]")      # soft hyphen, zero-width space and relatives

def clean(text):
    text = unicodedata.normalize("NFKC", text)     # the form that turns the single sign for fi into two letters
    text = INVISIBLE.sub("", text)                 # replace each invisible sign by nothing
    lines = (" ".join(line.split()) for line in text.split("\n"))    # single spaces inside each line
    return "\n".join(line for line in lines if line)       # the line breaks stay: headings depend on them

pdf = DOCS[2]["text"]
print(ascii(pdf[118:186]))                         # ascii() shows every unusual sign as a code
print(ascii(clean(pdf)[118:182]))
print("confirmed" in pdf, "->", "confirmed" in clean(pdf))
</script>
<script type="text/x-python" data-part="check">
assert clean("con\ufb01rm") == "confirm", f"The single sign for fi should become two letters. You have {ascii(clean('con\ufb01rm'))}. The form is 'NFKC'. 'NFC' keeps that sign."
assert clean("re\u00adceipt") == "receipt", f"The soft hyphen should vanish. You have {ascii(clean('re\u00adceipt'))}. Replace it by '', not by a space."
assert clean("30\u00a0 days ") == "30 days", f"Any run of spaces becomes one, and none stay at the ends. You have {ascii(clean('30\u00a0 days '))}. Use ' '.join(line.split())."
assert clean("# Title\n\nText") == "# Title\nText", "Line breaks between lines must survive, and empty lines go. Join the words of each line, not of the whole text."
</script>
<div data-hint>The name of the form is in The idea: four letters, as a string.</div>
<div data-hint><code>"NFKC"</code>, then <code>""</code>, then <code>" ".join(line.split())</code>.</div>
</py-cell>

### Step 2: exact copies

Keep the first text of each group. Do not throw away where the others were: people may link to them, and someone will ask why a page is missing.

<py-cell id="s2-exact" title="Step 2 · one text, several addresses" uses="clean_docs" needs="s1-clean">
<script type="text/x-python" data-part="starter">
def fingerprint(text):
    return hashlib.sha256(____.encode()).hexdigest()[:12]      # of the clean text, in small letters

def drop_exact(docs):
    kept = {}
    for doc in docs:
        key = fingerprint(doc["text"])
        if key in kept:
            kept[key]["also_at"].append(____)                  # remember where this copy was
        else:
            kept[key] = {**doc, "text": clean(doc["text"]), "also_at": []}
    return list(kept.values())

print("different texts as they came:", len({doc["text"] for doc in DOCS}))
for doc in drop_exact(DOCS):
    print(f"{doc['id']:13} also at {doc['also_at']}")
</script>
<script type="text/x-python" data-part="solution">
def fingerprint(text):
    return hashlib.sha256(clean(text).lower().encode()).hexdigest()[:12]      # of the clean text, in small letters

def drop_exact(docs):
    kept = {}
    for doc in docs:
        key = fingerprint(doc["text"])
        if key in kept:
            kept[key]["also_at"].append(doc["source"])         # remember where this copy was
        else:
            kept[key] = {**doc, "text": clean(doc["text"]), "also_at": []}
    return list(kept.values())

print("different texts as they came:", len({doc["text"] for doc in DOCS}))
for doc in drop_exact(DOCS):
    print(f"{doc['id']:13} also at {doc['also_at']}")
</script>
<script type="text/x-python" data-part="check">
assert fingerprint("30\u00a0days") == fingerprint("30 days"), "A no-break space must not change the fingerprint. Hash clean(text), not text."
assert fingerprint("Open Late") == fingerprint("open late"), "Capital letters should not make two texts different here. Add .lower()."
assert fingerprint("30 days") != fingerprint("14 days"), "Two different texts got the same fingerprint. Is the text itself in the hash?"
_k = drop_exact(DOCS)
assert len(_k) == 5, f"Six documents with one exact copy leave 5. You have {len(_k)}."
assert _k[0]["also_at"] == ["https://brindle.example/help/returns?utm_source=newsletter"], f"The kept web page should remember the address of the copy. It has {_k[0]['also_at']}. Append doc['source']."
</script>
<div data-hint>First <code>clean(text)</code>, then <code>.lower()</code>. The fingerprint is only for comparing. The stored text keeps its capitals.</div>
<div data-hint><code>clean(text).lower()</code> and <code>doc["source"]</code></div>
</py-cell>

All six texts differed as they came. After cleaning, two are equal. The PDF is still there, because it says "Type it in" where the web page says "Enter the code on the screen".

### Step 3: nearly the same

Cut a text into all runs of three words. "The shop pays for a" gives *the shop pays*, *shop pays for*, *pays for a*. One changed word therefore changes up to three pieces: little in a long text, much in a short one. Such a piece is called a [[shingle]], because the pieces overlap like tiles on a roof. Two texts with many pieces in common are similar. The measure is the [[Jaccard index|jaccard-index]]: pieces in both, divided by pieces in either.

By hand: {a, b, c} and {b, c, d} share 2 pieces, and there are 4 in all. 2 / 4 = 0.5.

<py-cell id="s3-near" title="Step 3 · how much do two texts share?" uses="clean_docs" needs="s1-clean">
<script type="text/x-python" data-part="starter">
def shingles(text, n=3):
    words = re.findall(r"[a-z0-9]+", body(text).lower())       # body: the text without the date line
    return {" ".join(words[i:____]) for i in range(len(words) - n + 1)}

def jaccard(a, b):
    return ____ / ____           # a and b are sets

texts = {doc["id"]: doc["text"] for doc in DOCS}
print(sorted(shingles("The shop pays for a return")))
for other in ("returns-news", "returns-pdf", "returns-2025", "opening"):
    print(f"returns-web and {other:13} {jaccard(shingles(texts['returns-web']), shingles(texts[other])):.0%}")
</script>
<script type="text/x-python" data-part="solution">
def shingles(text, n=3):
    words = re.findall(r"[a-z0-9]+", body(text).lower())       # body: the text without the date line
    return {" ".join(words[i:i + n]) for i in range(len(words) - n + 1)}

def jaccard(a, b):
    return len(a & b) / len(a | b)           # a and b are sets

texts = {doc["id"]: doc["text"] for doc in DOCS}
print(sorted(shingles("The shop pays for a return")))
for other in ("returns-news", "returns-pdf", "returns-2025", "opening"):
    print(f"returns-web and {other:13} {jaccard(shingles(texts['returns-web']), shingles(texts[other])):.0%}")
</script>
<script type="text/x-python" data-part="check">
assert shingles("one two three four") == {"one two three", "two three four"}, f"Four words give two pieces of three words. Yours: {sorted(shingles('one two three four'))}. The slice goes from i to i + n."
assert shingles("one two three", n=2) == {"one two", "two three"}, "With n=2 a piece has two words. Use n, not the number 3."
assert jaccard({"a", "b", "c"}, {"b", "c", "d"}) == 0.5, f"2 shared of 4 in all is 0.5. You have {jaccard({'a', 'b', 'c'}, {'b', 'c', 'd'})}. & gives the shared pieces, | gives all of them. Take len of both."
assert jaccard({"a"}, {"a", "b", "c", "d"}) == 0.25, "Divide by all pieces of BOTH sets, len(a | b), not by the size of one set."
</script>
<div data-hint>For sets, <code>a &amp; b</code> is what both have and <code>a | b</code> is what at least one has.</div>
<div data-hint><code>words[i:i + n]</code>, and <code>len(a &amp; b) / len(a | b)</code></div>
</py-cell>

Look at the last three numbers. The PDF says the same as the web page, in slightly other words: 62%. The wiki page of 2025 says something else, 14 days instead of 30 and 3 euros instead of 4: 83%. The wrong one is more similar. Remember this for Experiment 1.

<figure class="hand-note">
<svg viewBox="0 0 430 100" role="img" aria-label="Compared with the web page: the PDF is 62 percent similar and says the same. The wiki of 2025 is 83 percent similar and says 14 days.">
  <text x="14" y="32" font-size="18">PDF, 62%</text>
  <text x="170" y="32" font-size="17">30 days, 4 euros: the same rule</text>
  <text x="14" y="70" font-size="18">wiki 2025, 83%</text>
  <text x="170" y="70" font-size="17">14 days, 3 euros: an old rule</text>
  <path class="ink hl" d="M12 79 Q80 85 142 78"/>
</svg>
</figure>

### Step 4: a label on every chunk

One chunk per section, as in [Chunking](#/l/9-rag/chunking). `read_date(text)` finds the line "Updated: …" and returns a date such as `2026-03-12`, or `None`.

<py-cell id="s4-label" title="Step 4 · source, section, date, audience" uses="clean_docs">
<script type="text/x-python" data-part="starter">
def make_chunks(doc):
    text = clean(doc["text"])
    title, section, chunks = "", "", []
    for line in text.split("\n"):
        if line.startswith("## "):
            section = line[3:]
        elif line.startswith("# "):
            title = line[2:]
        elif not line.startswith("Updated:"):
            chunks.append({"id": f"{doc['id']}#{len(chunks)}", "text": line,
                           "source": doc["source"],
                           "section": ____,            # "Return a parcel > What it costs"
                           "updated": ____,
                           "audience": doc["audience"]})
    return chunks

def missing_fields(chunks):
    """{chunk id: names of its empty fields}, only for chunks that lack something."""
    report = {c["id"]: [name for name in ("source", "section", "updated", "audience") if ____] for c in chunks}
    return {chunk_id: names for chunk_id, names in report.items() if names}

chunks = [chunk for doc in drop_exact(DOCS) for chunk in make_chunks(doc)]
print(len(chunks), "chunks. The first:")
for name, value in chunks[0].items():
    print(f"  {name:9} {value}")
print("incomplete:", missing_fields(chunks))
</script>
<script type="text/x-python" data-part="solution">
def make_chunks(doc):
    text = clean(doc["text"])
    title, section, chunks = "", "", []
    for line in text.split("\n"):
        if line.startswith("## "):
            section = line[3:]
        elif line.startswith("# "):
            title = line[2:]
        elif not line.startswith("Updated:"):
            chunks.append({"id": f"{doc['id']}#{len(chunks)}", "text": line,
                           "source": doc["source"],
                           "section": f"{title} > {section}",            # "Return a parcel > What it costs"
                           "updated": read_date(text),
                           "audience": doc["audience"]})
    return chunks

def missing_fields(chunks):
    """{chunk id: names of its empty fields}, only for chunks that lack something."""
    report = {c["id"]: [name for name in ("source", "section", "updated", "audience") if not c.get(name)] for c in chunks}
    return {chunk_id: names for chunk_id, names in report.items() if names}

chunks = [chunk for doc in drop_exact(DOCS) for chunk in make_chunks(doc)]
print(len(chunks), "chunks. The first:")
for name, value in chunks[0].items():
    print(f"  {name:9} {value}")
print("incomplete:", missing_fields(chunks))
</script>
<script type="text/x-python" data-part="check">
_c = make_chunks(DOCS[0])
assert [c["section"] for c in _c] == ["Return a parcel > What it costs", "Return a parcel > How it works"], f"The section should be title > heading. Yours: {[c['section'] for c in _c]}."
assert all(c["updated"] == "2026-03-12" for c in _c), f"EVERY chunk needs the date of its document. Yours: {[c['updated'] for c in _c]}. Call read_date with the whole text, not with one line."
assert make_chunks(DOCS[5])[0]["updated"] is None, "The price page has no date. Leave None. Never fill in today's date."
_m = missing_fields([{"id": "x", "source": "s", "section": "t", "updated": None, "audience": "public"}, {"id": "y", "source": "s", "section": "t", "updated": "2026-01-01", "audience": "public"}])
assert _m == {"x": ["updated"]}, f"Only chunk x lacks something, its date. Yours: {_m}. The test is: not c.get(name)."
</script>
<div data-hint>The date stands once at the top of the document: <code>read_date(text)</code>.</div>
<div data-hint><code>f"{title} &gt; {section}"</code> and <code>not c.get(name)</code></div>
</py-cell>

Ten chunks, and two without a date: both come from the price page, which shows none. That is an honest result. **Do not fill the gap with today's date.** The page would look like the newest you have, for ever. Leave it empty, count the empty ones, and ask the owner of the page.

## Break it

<break-it id="b1">

**Experiment 1: throw out the near-duplicates.** A colleague writes `drop_near`. It goes through the documents and keeps one only if it is less than 50% similar to every document kept so far. Today the wiki was loaded first, then the website.

<predict-q id="b1-p" kind="choice">

A customer asks after how many days the shop no longer pays. What does the index know now?

- 30 days, from the web page
- Both 14 and 30 days
- <span data-correct>Only 14 days, from 2025</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the first one wins" uses="clean_docs">
<script type="text/x-python" data-part="starter">
def drop_near(docs, limit):
    kept = []
    for doc in docs:
        if all(jaccard(shingles(doc["text"]), shingles(k["text"])) < limit for k in kept):
            kept.append(doc)
    return kept

wiki_first = sorted(DOCS, key=lambda doc: doc["id"] != "returns-2025")
newest_first = sorted(DOCS, key=lambda doc: read_date(doc["text"]) or "", reverse=True)      # no date: last

for name, docs in [("wiki first", wiki_first), ("newest first", newest_first)]:
    for limit in (0.5, 0.6, 0.8, 0.9):
        kept = drop_near(docs, limit)
        days = [d for d in ("14 days. After", "30 days. After") if any(d in clean(doc["text"]) for doc in kept)]
        print(f"{name:13} limit {limit}  {len(kept)} kept  knows {[d[:7] for d in days]}  {[doc['id'] for doc in kept if 'returns' in doc['id']]}")
</script>
</py-cell>

<div slot="why">

**Only 14 days.** The wiki page came first, so it stayed. The web page is 83% similar to it and the PDF 51%, so both were thrown out, and with them the rule that is valid today. The job reports success: six documents in, three out.

No limit repairs this. With the wiki first, every limit in the table leaves the old rule in the index. The old version is *more* similar to the web page than the honest copy is, because a new version of a rule often changes one number. The measure sees 58 of 70 pieces in common. It does not know that the other pieces are the point.

What repairs it is the order. Sort by date, newest first, and limits from 0.5 to 0.8 keep the new rule and drop the old one. Newest first, 3 of the six documents are left at 0.5 and 0.6 (the web page and the two other pages), and 4 at 0.8, where the PDF stays too. So similarity may only **find** candidates. The date, or a person, **decides** which one stays. That needs the metadata, and this is why you read the date before you remove copies.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a date with two readings.** Two pages state the price of a small door. One was "Updated: 20 March 2026", the other "Updated: 03/04/2026". Your rule is: the newest wins.

<predict-q id="b2-p" kind="choice">

Which price wins?

- 2 euros, from 20 March
- 3 euros, from 03/04
- <span data-correct>It depends on the country of whoever wrote the page</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · 03/04/2026" uses="clean_docs">
<script type="text/x-python" data-part="starter">
from datetime import datetime

pages = [("2 euros", "20 March 2026"), ("3 euros", "03/04/2026")]
for reading, pattern in [("day first", "%d/%m/%Y"), ("month first", "%m/%d/%Y")]:
    dated = []
    for price, written in pages:
        iso = read_date(f"Updated: {written}") or datetime.strptime(written, pattern).date().isoformat()
        dated.append((iso, price))
    print(f"{reading:12} {dated}  the newest says {max(dated)[1]}")

print("read_date on 03/04/2026:", read_date("Updated: 03/04/2026"))
print("read_date on 25/04/2026:", read_date("Updated: 25/04/2026"), " (only one reading is possible here)")
</script>
</py-cell>

<div slot="why">

**It depends.** Read with the day first it is 3 April, and 3 euros wins. With the month first it is 4 March, and 2 euros wins. Python reads both without complaint. A guess would be right for some sources and wrong for others, and no error would tell you.

Our `read_date` refuses such a date and returns `None`. It even refuses 25/04/2026, which has only one reading. That is on purpose: a source that writes 25/04 also writes 03/04, and it needs a rule of its own.

So decide **per source**, once, with evidence: look for a day above 12 in its dates. Then store all dates in one form, `2026-04-03`. In this form the order of the alphabet is the order of time, which is why `max` works here on plain text.

</div>
</break-it>

## In real models

What we expect to last:

- **Equal must mean equal before you compare.** Every later step, from hashes to keyword search, trusts it.
- **Similar is not the same as redundant.** A measure of overlap cannot tell a copy from a correction.
- **Metadata is cheapest at the start.** The step that opens the document knows its source, date and rights. Every later step would have to guess.
- **An empty field beats an invented one.** You can count empty fields. You cannot count wrong ones.

The work is old. Chip Huyen's *AI Engineering* (2025) gives data processing a part of its own in chapter 8, with sections named "Inspect Data", "Deduplicate Data" and "Clean and Filter Data". That chapter is about data for training. We read its table of contents, not the chapter.

For training the stakes are measured. Lee and others found one English sentence of 61 words repeated over 60,000 times in the C4 dataset. Models trained on the data without duplicates "emit memorized text ten times less frequently". <claim-tag kind="documented"></claim-tag> That result is about training. For search, the loss is different: places in the results.

<right-now checked="2026-12-26">

**In tools.** Trafilatura 2.4.0, the extractor from the last lesson, brings both tests of this one: exact matching of text parts, and near-duplicates with a method called Simhash. Its docs say deduplication "is not activated by default". It also returns fields with the text when you ask for them: title, author, address, date, site name, a fingerprint and more. We did not run it. Sources: [deduplication](https://trafilatura.readthedocs.io/en/latest/deduplication.html) · [usage](https://trafilatura.readthedocs.io/en/latest/usage-python.html)

</right-now>

**What to do with this as an engineer**

1. Write one `clean` function. Use it for documents **and** for questions, or the two will not match.
2. Make `missing_fields` a gate: no source or no audience, no index. Nobody may guess who is allowed to read a chunk. For dates, count the gaps and publish the number.
3. Print what the duplicate step removes, in pairs, and read 20 of them. It takes minutes.
4. Keep the raw text. When `clean` changes, you will run it again.

## Go deeper

### NFKC also breaks things

NFKC folds "special versions" of a sign into the plain one. Sometimes the special version was the meaning.

<py-cell id="d0-nfkc" title="What else does NFKC change?" uses="clean_docs">
<script type="text/x-python" data-part="starter">
for text in ["30\u00a0days", "con\ufb01rm", "20 m\u00b2", "10\u2076 parcels", "1\u00bd hours", "note \u2460", "\u201cquote\u201d", "9\u201317"]:
    print(f"{text!r:22} -> {clean(text)!r}")
</script>
</py-cell>

10⁶ parcels became 106 parcels, and 1½ hours reads like 11/2 hours. The Unicode standard warns that the forms with a K "must not be blindly applied to arbitrary text". <claim-tag kind="documented"></claim-tag> Notice also what it leaves alone: curly quotes and the long dash between 9 and 17 stay as they are. If your sources mix “ and ", add your own rule.

A safe habit is two texts per chunk. One is lightly cleaned, for showing and quoting. The other is strongly cleaned, for hashing and keyword search. For scientific or legal text, use the milder form NFC and replace the few signs that hurt you, one by one.

### Exercise: compare without comparing

Six documents make 15 pairs. A thousand make 499,500. A million make almost 500 billion, so nobody compares all pairs of sets. The usual way out is [[MinHash|minhash]], in two moves.

**Move 1: a short signature.** Give every piece of a text a random-looking number, by hashing it, and keep only the smallest. Do two texts have the same smallest piece? The smallest of all pieces in either text is equally likely to be any of them. The two agree exactly when it is a shared one. So the chance of agreeing *is* the Jaccard index. Repeat with 64 different hash functions, and the share of agreements estimates it.

<py-cell id="d1-minhash" title="Exercise · 64 numbers instead of a text" uses="clean_docs">
<script type="text/x-python" data-part="starter">
def digest(i, piece):
    """Hash function number i."""
    return hashlib.sha256(f"{i}|{piece}".encode()).hexdigest()

def signature(pieces, size=64):
    return [____ for i in range(size)]                 # for each hash function: its smallest value over all pieces

def estimate(sig_a, sig_b):
    return ____                                        # the share of places where the two agree

sets = {doc["id"]: shingles(doc["text"]) for doc in DOCS}
print("                 exact   16    64    256 hash functions")
for other in ("returns-news", "returns-pdf", "returns-2025", "opening"):
    row = [estimate(signature(sets["returns-web"], n), signature(sets[other], n)) for n in (16, 64, 256)]
    print(f"{other:15} {jaccard(sets['returns-web'], sets[other]):6.0%}" + "".join(f"{x:6.0%}" for x in row))
</script>
<script type="text/x-python" data-part="solution">
def digest(i, piece):
    """Hash function number i."""
    return hashlib.sha256(f"{i}|{piece}".encode()).hexdigest()

def signature(pieces, size=64):
    return [min(digest(i, piece) for piece in pieces) for i in range(size)]

def estimate(sig_a, sig_b):
    return sum(a == b for a, b in zip(sig_a, sig_b)) / len(sig_a)

sets = {doc["id"]: shingles(doc["text"]) for doc in DOCS}
print("                 exact   16    64    256 hash functions")
for other in ("returns-news", "returns-pdf", "returns-2025", "opening"):
    row = [estimate(signature(sets["returns-web"], n), signature(sets[other], n)) for n in (16, 64, 256)]
    print(f"{other:15} {jaccard(sets['returns-web'], sets[other]):6.0%}" + "".join(f"{x:6.0%}" for x in row))
</script>
<script type="text/x-python" data-part="check">
_s = signature({"a b c", "b c d"}, 8)
assert len(_s) == 8, f"A signature of size 8 has 8 values. Yours has {len(_s)}."
assert _s[3] == min(digest(3, "a b c"), digest(3, "b c d")), "Place i holds the smallest digest(i, piece) over all pieces. Use min, and pass i."
assert signature({"b c d", "a b c"}, 8) == _s, "The order of the pieces must not matter."
assert estimate([1, 2, 3, 4], [1, 9, 3, 8]) == 0.5, f"Two of four places agree: 0.5. You have {estimate([1, 2, 3, 4], [1, 9, 3, 8])}. Compare place by place with zip, and divide by the length."
assert estimate([1, 2, 3, 4], [4, 3, 2, 1]) == 0, "Only the same place counts. Do not turn the signatures into sets."
</script>
<div data-hint><code>min(digest(i, piece) for piece in pieces)</code></div>
<div data-hint><code>sum(a == b for a, b in zip(sig_a, sig_b)) / len(sig_a)</code></div>
</py-cell>

The estimate is rough. For the PDF, 64 functions say 81% and the truth is 62%. With 256 it is 68%. More functions, less luck. So use it to find candidates, and compute the exact number for those.

**Move 2: only look at texts that share a bucket.** Cut the signature of 64 into 16 bands of 4 numbers. Texts that agree in all 4 numbers of any band land in the same bucket, as in a hash table. Only they become candidates. For similarity *s*, one band agrees with chance $s^4$. So at least one of 16 agrees with chance $1 - (1 - s^4)^{16}$.

<py-cell id="d2-bands" title="Exercise · who meets in a bucket?" uses="clean_docs">
<script type="text/x-python" data-part="starter">
def chance(s, bands, rows):
    """The chance that two texts of similarity s agree in all rows of at least one band."""
    return ____

print("similarity   16 bands of 4   8 bands of 8   32 bands of 2")
for s in (0.2, 0.4, 0.6, 0.8, 0.9):
    print(f"{s:8.0%} {chance(s, 16, 4):14.0%} {chance(s, 8, 8):14.0%} {chance(s, 32, 2):14.0%}")
</script>
<script type="text/x-python" data-part="solution">
def chance(s, bands, rows):
    """The chance that two texts of similarity s agree in all rows of at least one band."""
    return 1 - (1 - s ** rows) ** bands

print("similarity   16 bands of 4   8 bands of 8   32 bands of 2")
for s in (0.2, 0.4, 0.6, 0.8, 0.9):
    print(f"{s:8.0%} {chance(s, 16, 4):14.0%} {chance(s, 8, 8):14.0%} {chance(s, 32, 2):14.0%}")
</script>
<script type="text/x-python" data-part="check">
assert abs(chance(0.5, 1, 1) - 0.5) < 1e-9, "One band of one number agrees with chance s."
assert abs(chance(0.5, 1, 2) - 0.25) < 1e-9, f"One band of two numbers: both must agree, 0.5 × 0.5 = 0.25. You have {chance(0.5, 1, 2)}. That is s ** rows."
assert abs(chance(0.5, 2, 1) - 0.75) < 1e-9, f"Two bands of one number: 1 minus the chance that both fail, 1 - 0.5 × 0.5 = 0.75. You have {chance(0.5, 2, 1)}."
</script>
<div data-hint>One band agrees: <code>s ** rows</code>. It fails: one minus that. All bands fail: that to the power of <code>bands</code>.</div>
<div data-hint><code>1 - (1 - s ** rows) ** bands</code></div>
</py-cell>

With 16 bands of 4, pairs at 20% meet in 3% of cases, and pairs at 80% nearly always. A pair at 60% is found 89% of the time. With 8 bands of 8 it is 13%. You choose where the step lies, and pay with missed pairs on one side or extra work on the other. The paper by Lee and others works in this way: MinHash finds pairs, and a slower measure with a limit of 0.8 confirms them.

For a few thousand documents, compare all pairs and skip all this.

### One text, several addresses

Our newsletter link had `?utm_source=newsletter` at its end. It is the same page. Web pages collect such twins: with and without `www`, sorted lists, print versions. Google calls the choice of one address **canonicalization**, and names region, device, protocol and site functions among the reasons for copies. A page can name its main address in `<link rel="canonical">`. Google treats that as "a hint, not a rule", and so should you: compare the texts.

Strip the parameters that you know to be for tracking. Do not strip all of them, because `?id=17` and `?id=18` can be two articles.

### When copies have different readers

The wiki page is for staff, the web page is public. Suppose the texts were equal. Which audience does the kept chunk get?

If you keep the public label, a text from the staff wiki becomes public. That may be right, since the same words are on the website. But if a script assumed it, one wrong copy would open a secret. If you keep the staff label, customers lose a page they could always read. The clean way: **remove copies only within one audience.** Put the audience into the fingerprint, next to the text. [Access control](#/l/9-rag/access-control) builds the check that uses the field.

### Which fields, and what for

| Field | Used for | Take it from |
|---|---|---|
| `id` and document id | Updating and deleting the right rows | Your own scheme, stable over runs |
| `source` | Links in answers, repairs | The step that fetched the file |
| `section`, page number | Citing the right place, context for the chunk | Headings, the parser |
| `updated` | Newest version, "as of" in the answer | The document. Else the source system |
| `fetched` | How old is our copy? | The clock at fetch time |
| `audience` | Who may see it | The source system. Never guessed |
| `language`, `kind` | Filters | Detection, a rule per source |
| versions of parser and `clean` | Knowing what to run again | Your code |

`updated` and `fetched` are two different facts. Do not write the second into the first.

Two places for a field: **beside** the text, to filter on, and **inside** the text that is embedded, so that the search can match it. The section path belongs in both. An address or a hash belongs only beside it. How filters behave in a vector search is the subject of [Metadata filtering](#/l/9-rag/metadata-filtering), and [Keeping an index in sync](#/l/9-rag/keeping-an-index-in-sync) shows how to change a field without a new embedding.

<figure class="hand-note">
<svg viewBox="0 0 450 140" role="img" aria-label="Two dates: updated says how old the words are, fetched says how old your copy is. Writing today's date into updated is crossed out.">
  <text x="14" y="34" font-size="19">updated</text><text x="130" y="34" font-size="17">how old are the words?</text>
  <text x="14" y="66" font-size="19">fetched</text><text x="130" y="66" font-size="17">how old is our copy?</text>
  <text x="14" y="112" font-size="18">no date? write today's</text>
  <path class="ink no" d="M8 107 L196 100"/>
  <text x="220" y="112" font-size="18">leave it empty, count it</text>
  <path class="ink hl" d="M218 121 Q312 127 404 120"/>
</svg>
</figure>

### May a model fill the gaps?

A model can read a page and suggest a topic, a summary or a date. Tools offer this. Treat the result as a guess, and store it as one: `topic_guess`, with the model's name. A wrong topic costs a search result. A wrong date decides which rule is valid, and a wrong audience is a leak. For those two, take only what the source states. This is our judgement. We ran no model here.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| A word is on the page and keyword search misses it | Signs like ﬁ, or a soft hyphen | Print `ascii(text)` of that chunk |
| The question finds nothing, though the text is clean | The question is not cleaned the same way | Same function on both sides |
| Three of five results are the same text | Exact or near copies | Fingerprint and similarity of the results |
| The answer quotes last year's rule | Old version kept, new one dropped as a copy | List removed pairs with their dates |
| Everything was "updated today" | The date of the import went into `updated` | Count documents per date |
| "106 parcels" in an answer | NFKC on powers | Search the raw texts for ⁶, ², ½ |
| Headings vanish, one chunk per document | `clean` joined all lines | Count line breaks before and after |

### Harder exercises

1. Write `differs(a, b)`: the numbers that appear in only one of two near-duplicates. Use it to sort pairs into "copy" and "maybe a new version". What does it say about the PDF, and about the wiki page?
2. Put `audience` into the fingerprint of step 2. Which of the six documents are affected?
3. In step 3, compare whole documents with n = 1, 3 and 5 words. Does any n put the PDF above the wiki page?

### Interview questions

**How do you remove duplicates from a document collection?**
Clean first, then hash for exact copies. For near copies, shingles and Jaccard, with MinHash and buckets when there are too many pairs. Similarity only finds candidates. Date and source decide which one stays, and I keep the addresses of the others.

**Our assistant quotes an old rule although the new page is indexed. Or is it?**
I would check that. A near-duplicate step may have removed the new page, because versions differ in one number. I look at the list of removed pairs. If both are in, it is a question of dates: [stale documents](#/l/9-rag/stale-documents).

**Which metadata would you never leave out?**
A stable id, the source, the section, the date the document states, and who may read it. The last one because adding it later means that until then everybody could read it.

**What do you do with documents that have no date?**
Leave the field empty, count them, and ask the source system or the owner. I never use the import date in its place. I store that in its own field.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Two copies look the same on the screen and have different fingerprints. Name two causes, and the repair.

<div slot="answer">

A no-break space, a zero-width space, a soft hyphen, or fi as one sign. Clean before hashing: NFKC, remove invisible signs, single spaces.

</div>
</recall-q>
<recall-q id="r2">

The PDF copy is 62% similar to the web page, the outdated wiki page 83%. What follows for a rule that drops near-duplicates?

<div slot="answer">

No limit can separate a copy from an old version. Similarity only finds candidates. Go through them newest first, or let a person decide, so that the valid version stays.

</div>
</recall-q>
<recall-q id="r3">

A document has no date, and another says 03/04/2026. What do you store in `updated`?

<div slot="answer">

Nothing for the first: leave it empty and count it. For the second, nothing until you know how this source writes dates. Then one form for all, such as 2026-04-03. Never the date of the import.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="unicode-tr15,lee-dedup-2022,trafilatura-dedup,google-canonicalization,huyen-ai-engineering-toc"></res-list>
