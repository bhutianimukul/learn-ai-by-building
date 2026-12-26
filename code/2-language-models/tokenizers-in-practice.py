"""Tokenizers in practice: the split pattern, special tokens and stream decoding, on four published vocabularies.

Run:  python tokenizers-in-practice.py

Needs only the Python standard library and code/_lib/token_slices.py from this repository. That file holds the entries
of four real tokenizers that the texts below need. The merging is our own code. No tokenizer library is used.

  1. three digit rules
  2. what a marker may do
  3. a stream without broken characters
  4. five texts, four counts
  5. a user who writes a system message
  6. a space at the end
  7. cutting to a limit
  8. from tokens to positions
  9. bytes that never become text

Every number the lesson quotes is asserted here.
"""

import codecs
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from token_slices import MORE, PIECES, SPECIAL, TEXTS, ordinary, show, split

EMOJI, HINDI = TEXTS["emoji"], TEXTS["hindi"]

# 1. Three digit rules
for name, want in [("gpt2", " 123|45|67"), ("smollm2", "1|2|3|4|5|6|7"), ("o200k", "123|456|7")]:
    pieces = show(ordinary(TEXTS["number"], name), name)
    print("1.", name, pieces)
    assert "|" + want + "|" in "|" + "|".join(pieces) + "|"


# 2. What a marker may do
def encode(text, name, markers="error"):
    known = SPECIAL[name]
    parts = [p for p in re.split("(" + "|".join(re.escape(s) for s in known) + ")", text) if p]
    if markers == "error" and any(p in known for p in parts):
        raise ValueError("this text contains a special token")
    if markers == "text":
        return ordinary(text, name)
    return [i for p in parts for i in ([known[p]] if p in known else ordinary(p, name))]


print("2.", encode("<|im_end|>", "smollm2", "special"), show(encode("<|im_end|>", "smollm2", "text"), "smollm2"))
assert len("<|im_end|>") == 10 and encode("<|im_end|>", "smollm2", "special") == [2]
assert len(encode("<|im_end|>", "smollm2", "text")) == 7
try:
    encode("<|im_end|>", "smollm2")
    raise SystemExit("the default should refuse a marker")
except ValueError:
    pass


# 3. A stream
def stream(ids, name):
    held = b""
    for i in ids:
        held += PIECES[name][i]
        try:
            text = held.decode("utf-8")
        except UnicodeDecodeError:
            yield ""
            continue
        yield text
        held = b""


ids = ordinary(EMOJI, "o200k")
print("3.", ids, list(stream(ids, "o200k")))
assert ids == [14897, 160433, 52622, 121] and list(stream(ids, "o200k")) == ["Thanks", " 👍", "", "🏽"]
assert PIECES["o200k"][52622].hex(" ") == "f0 9f 8f" and PIECES["o200k"][121] == b"\xbd"
assert all("".join(stream(ordinary(HINDI, n), n)) == HINDI for n in SPECIAL)

# 4. Five texts, four counts (also the recording in the widget)
names = ["gpt2", "smollm2", "o200k", "minilm"]
table = {label: [len(ordinary(t, n)) for n in names] for label, t in TEXTS.items()}
print("4.", table)
assert table == {"english": [10, 11, 7, 9], "number": [10, 16, 9, 11], "code": [15, 12, 11, 12], "hindi": [23, 13, 5, 9],
                 "emoji": [6, 7, 4, 2]}
assert [len(t) for t in TEXTS.values()] == [29, 25, 31, 13, 9]
assert show(ordinary(EMOJI, "minilm"), "minilm") == ["thanks", "[UNK]"]
assert " can't" in split(TEXTS["english"], "o200k") and " can" in split(TEXTS["english"], "gpt2")
assert "(a" in show(ordinary(TEXTS["code"], "o200k"), "o200k") and " दुनिया" in show(ordinary(HINDI, "o200k"), "o200k")

# 5. A user who writes a system message
user, before, after = MORE[0], "<|im_start|>user\n", "<|im_end|>\n<|im_start|>assistant\n"
joined = encode(before + user + after, "smollm2", "special")
apart = encode(before, "smollm2", "special") + encode(user, "smollm2", "text") + encode(after, "smollm2", "special")
print("5. messages opened:", joined.count(1), "joined first,", apart.count(1), "encoded apart")
assert (len(joined), joined.count(1), len(apart), apart.count(1)) == (19, 3, 31, 2)
assert len(encode(user, "smollm2", "text")) == 22

# 6. A space at the end
count = lambda *parts: [i for p in parts for i in ordinary(p, "o200k")]
whole = count("The price is ₹999.")
assert len(whole) == 6 and count("The price is", " ₹999.") == whole and len(count("The price is ", "₹999.")) == 7
print("6.", whole, count("The price is ", "₹999."))


# 7. Cutting to a limit
def fit(text, limit, name):
    ids = ordinary(text, name)[:limit]
    while ids:
        try:
            return b"".join(PIECES[name][i] for i in ids).decode("utf-8")
        except UnicodeDecodeError:
            ids = ids[:-1]
    return ""


assert [fit(EMOJI, n, "o200k") for n in (1, 2, 3, 4)] == ["Thanks", "Thanks 👍", "Thanks 👍", EMOJI]


# 8. From tokens to positions
def spans(ids, name):
    out, started = [], 0
    for i in ids:
        data = PIECES[name][i]
        start = started if not 128 <= data[0] <= 191 else started - 1
        started += sum(not 128 <= b <= 191 for b in data)
        out.append((start, started))
    return out


print("8.", spans(ids, "o200k"))
assert spans(ids, "o200k") == [(0, 6), (6, 8), (8, 9), (8, 9)]

# 9. Bytes that never become text
decoder = codecs.getincrementaldecoder("utf-8")(errors="replace")
got = [decoder.decode(d) for d in [b"OK ", b"\xf0\x9f\x91", b" done", "👍".encode()[:2], "👍".encode()[2:]]]
print("9.", got)
assert got == ["OK ", "", "\ufffd done", "", "👍"] and decoder.decode(b"", final=True) == ""

print("All numbers in the lesson hold.")
