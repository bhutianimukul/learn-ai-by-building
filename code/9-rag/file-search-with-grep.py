"""File search with grep: answer questions about a repository with three small tools and no index.

Run:  python file-search-with-grep.py                    the whole lesson, with its numbers checked
      python file-search-with-grep.py "extend_code"      your own pattern over the small repository

Needs only the Python standard library, and code/_lib/small_repo.py and code/_lib/bm25.py from this repository.
No model is used. The searches are chosen by a scripted stand-in: rules written by us.

The idea: give a model a tool that lists files, one that finds lines, and one that reads part of a file. It searches,
looks at the hits, and opens only the lines it needs. Nothing is built before the question, so nothing can be stale.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and the rest in Go deeper:
  1. grep: path, line number, line
  2. a limit that says what it cut, and a mode that returns only paths
  3. read a part of a file
  4. the loop, and the same 12 questions against an index
  5. a file that changed after the index was built
  6. a limit that says nothing
  7. lines of context, and an index for grep itself
"""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import bm25
from small_repo import (FILES, QUESTIONS, board, code_words, grep, index_search, investigate, make_chunks, read, tokens,
                        visible)


# ---------- 7. context, and a trigram index ----------

def grep_context(pattern, glob="**/*", before=0, limit=20):
    """grep that also shows the lines before each match. Matches have a colon, context lines a dash, as in grep."""
    out, found = [], 0
    for path in visible(glob):
        lines, last = FILES[path].splitlines(), 0
        for number, line in enumerate(lines, 1):
            if re.search(pattern, line):
                found += 1
                if found <= limit:
                    for n in range(max(last + 1, number - before), number):
                        out.append(f"{path}-{n}-{lines[n - 1]}")
                    out.append(f"{path}:{number}:{line}")
                    last = number
    return "\n".join(out) + (f"\n[cut: {limit} of {found} matches shown]" if found > limit else "")


def trigrams(text):
    return {text[i:i + 3] for i in range(len(text) - 2)}


def build_trigram_index(files):
    index = {}
    for path, text in files.items():
        for gram in trigrams(text):
            index.setdefault(gram, set()).add(path)
    return index


def candidates(literal, index, files):
    """The files that hold every trigram of the literal. They MAY hold the literal. No other file can."""
    grams = trigrams(literal)
    if not grams:
        return set(files)                      # shorter than three letters: the index cannot help
    return set.intersection(*(index.get(gram, set()) for gram in grams))


def main():
    print("== The repository")
    total = sum(tokens(FILES[p]) for p in visible())
    print(f"{len(FILES)} files, {len(visible())} that grep looks at, about {total} tokens in those")
    assert (len(FILES), len(visible()), total) == (20, 19, 1706)

    print("\n== 1 to 3. The tools")
    print(grep("MAX_OPEN_SECONDS"))
    print(read("src/doors/sensor.py", offset=1, limit=6))
    print(grep("audit", limit=3))
    print("tokens: lines", tokens(grep("audit")), " paths only", tokens(grep("audit", mode="files")))
    assert len(grep("MAX_OPEN_SECONDS").splitlines()) == 4
    assert grep("money back") == "No matches for money back"
    assert (tokens(grep("audit")), tokens(grep("audit", mode="files"))) == (254, 36)
    one = investigate(QUESTIONS[2])
    assert (one["calls"], one["returned"], one["sent"]) == (2, 157, 286)

    print("\n== 4. Twelve questions, three ways")
    chunks = make_chunks()
    index = bm25.build_index(chunks, code_words)
    ways = {}
    for guesses in (False, True):
        ways[f"grep and read, guesses {guesses}"] = board(lambda q: investigate(q, guesses=guesses))
        ways[f"index, best 3,  guesses {guesses}"] = board(lambda q: index_search(q, chunks, index, bm25.search, guesses))
    for k in (5, 10):
        ways[f"index, best {k}, guesses True"] = board(lambda q: index_search(q, chunks, index, bm25.search, True, k))
    for name, (rows, totals) in ways.items():
        print(f"{name:32}", " ".join(f"{kind} {a}/{b}" for kind, (a, b) in rows.items()), totals)
    got = {name: ([rows[kind][0] for kind in ("name", "meaning", "every")], *totals.values()) for name, (rows, totals) in ways.items()}
    assert len(chunks) == 27
    assert got["grep and read, guesses True"] == ([4, 4, 3], 20, 2003, 3239)
    assert got["index, best 3,  guesses True"] == ([4, 4, 1], 12, 2719, 2831)
    assert got["grep and read, guesses False"][0] == [4, 0, 3] and got["index, best 3,  guesses False"][0] == [4, 1, 1]
    assert got["index, best 10, guesses True"][:3] == ([4, 4, 4], 12, 6282)

    print("\n== 5. A file that changed")
    before = FILES["src/doors/sensor.py"]
    FILES["src/doors/sensor.py"] = before.replace("MAX_OPEN_SECONDS = 60", "MAX_OPEN_SECONDS = 90")
    asked = QUESTIONS[2]
    old = index_search(asked, chunks, index, bm25.search)["seen"]
    new = investigate(asked)["seen"]
    said = [set(re.findall(r"MAX_OPEN_SECONDS = (\d+)", text)) for text in (old, new)]
    print("index says:", said[0], " grep says:", said[1])
    assert said == [{"60"}, {"90"}]
    FILES["src/doors/sensor.py"] = before

    print("\n== 6. A silent limit")
    for limit, files_seen in ((5, 2), (20, 7)):
        text = grep("audit", limit=limit)
        seen = sorted({line.split(":")[0] for line in text.splitlines() if not line.startswith("[")})
        print(f"at most {limit} lines: {len(seen)} files. Last line: {text.splitlines()[-1]}")
        assert len(seen) == files_seen
    print("paths only:", grep("audit", mode="files").splitlines())

    print("\n== 7. Context, and an index for grep")
    print(grep_context("check_door", glob="tests/**", before=3))
    files = {p: FILES[p] for p in visible()}
    grams = build_trigram_index(files)
    print(len(grams), "trigrams")
    assert "def test_open_too_long" in grep_context("check_door", glob="tests/**", before=3) and len(grams) == 2110
    for literal, opened in (("extend_code", 2), ("refund", 4), ("E41", 3), ("def ", 13), ("or", 19)):
        maybe = candidates(literal, grams, files)
        real = {p for p in files if literal in files[p]}
        assert real <= maybe and len(maybe) == opened
        print(f"{literal!r}: open {len(maybe)} of {len(files)} files, {len(real)} hold it")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        print(grep(sys.argv[1]))
    else:
        main()
