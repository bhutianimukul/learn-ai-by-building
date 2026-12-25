# Claim and link check: "Just enough Python"

Checked 25 December 2026. Pages and raw files were fetched with `curl`. Python behaviour was checked on a local 3.14. Line numbers below are lines of `lessons/0-start/just-enough-python.md`.

## Must fix

1. **"JavaScript has no `zip`" is out of date** (line 67, Predict reveal). MDN: `Iterator.zip()` is "Baseline 2026 Newly available. Since December 2026, this feature works across the latest devices and browser versions." It stops at the shortest input by default (`mode: "shortest"`) and also has a `"strict"` mode. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Iterator/zip
   Suggested: "JavaScript only gained `Iterator.zip` in late 2026, so most JavaScript you have read uses an index loop that stops at `length - 1`."
2. **The same point in the Go deeper table** (line 914, "Two lists at once", JavaScript or Java column: "an index loop"). Suggested: "`Iterator.zip([a, b])` in new JavaScript; otherwise an index loop". If either change is made, add the MDN page to the front-matter `sources` and to the claims sheet.

## Should fix

1. **Comprehension traceback frames** (lines 880 and 1203). "A comprehension does not get its own entry" is true of list, dict and set comprehensions only. A generator expression still has its own frame: on 3.14, `list(1/x for x in [0])` shows `in <genexpr>`. Line 1019 calls that form "a comprehension in round brackets", so say "a list, dict or set comprehension".
2. **Dict keys** (line 1244): "only unchangeable values are allowed as keys" is too strong. Keys must be hashable. Lists, dicts and sets are not, but an object of your own class (such as `Value`) is mutable and still works as a key. A tuple that holds a list cannot be a key. Suggested: "A key must be hashable: its hash must not change. Built-in containers that can change, such as lists, are not allowed."
3. **"Sharing those is safe"** (line 287): a tuple can hold a list, and that list can still change. Add "as long as what is inside them cannot change either".
4. **"One list for the whole server"** (line 674): a default is shared within one Python process. A server with several worker processes has one list per process. Say "server process".
5. **Unsupported universal claim** (line 871): "That is true of every model vendor's Python library you will use in this course." Only Anthropic's was checked. Narrow it, or source the others.
6. **Resource `karpathy-microgpt`**: "you can read every line of its syntax" overclaims. The file uses `__slots__` (line 31) and a comprehension with several `for` clauses (line 89), and the lesson teaches neither. Say "nearly every line".
7. **Resource `karpathy-nanogpt-prepare`**: "Sixty lines". The file has 68. Say "Under 70 lines".
8. **Moved links** (all still work through a 301, and the anchors exist):
   - `docs.python.org/3.14/library/stdtypes.html` is now `/3.14/builtins/stdtypes.html`.
   - `docs.python.org/3.14/library/functions.html` is now `/3.14/builtins/functions.html`.
   - `github.blog/news-insights/...` (three Octoverse links) now goes to `blog.github.com/news-insights/...`.
9. **Minor** (line 1025): each line from a file ends in a newline, except possibly the last one.

## Could not open

- GitHub gist API: 502. Not needed: the gist's revisions page shows it was created on 2026-02-11.
- Nothing else failed. The micrograd video was not watched, so "from an empty file" (line 1177) and "typing every line" (resource `karpathy-micrograd-video`) are not verified. Its title, date (2022-08-16), length (8,752 s) and the 19:09 chapter are confirmed from the page.

## Items the claims sheet could not confirm

- **microgpt gist date**: confirmed, 2026-02-11.
- **Pyodide 314.0.8**: confirmed. Released 2026-11-13; its `pyodide-lock.json` says Python 3.14.2.
- **Java statements**: `ArrayList` is a "Resizable-array implementation" (confirmed); integer division "rounds toward 0" (JLS 15.17, confirmed); try-with-resources (Oracle tutorial, confirmed); `function*` (MDN, confirmed). "No operator overloading" in Java and JavaScript, and "a record in Java" as the nearest thing to a tuple, have no source; both are correct as far as general knowledge goes.
- **Quoted code from minbpe, nanoGPT, micrograd, microgpt**: every cited line was opened and matches. A script confirmed that each non-`...` line in the "In real models" code blocks exists verbatim (leading spaces aside) in the linked file.

## Claims with no source

- "Python code for AI is full of one-liners like this" (line 67); "Short and dense is the house style" (line 870).
- "Open any well-known piece of it and you find the same ten constructs" (line 776). Four Karpathy projects and two vendor snippets do not show this for all AI code.
- "Libraries for models use `**kwargs` heavily" (line 962).
- "This is how training code feeds a model" and "the shape of every streamed reply" (line 984).
- "0 is one of its most used values" for temperature (line 1077).
- "Teams run a type checker alongside their tests" (line 1229).

## Table

| Claim or link | Result |
|---|---|
| All front-matter URLs | Open (200). Moved ones are listed above. |
| Commit-pinned GitHub links and dates (base.py 2024-02-19, basic.py 2024-02-18, prepare.py 2023-03-08, engine.py 2020-04-18) | Open; dates match. |
| README last changed 2026-12-20; "Python 3.10+"; model `claude-opus-5-6`; example quoted | Confirmed. |
| Streaming example; `with` closes the stream on exit | Example verbatim. Exit behaviour confirmed in the SDK's `helpers.md`: "The stream will be cancelled when the context manager exits". |
| Quoted lines: minbpe base 20–21, basic 21/30/35/64; nanoGPT 19–20/27/30/32–33/39; micrograd 93–94; microgpt 19/30/39–41/52/80/111/164/184; `get_stats` default `None` | All verbatim. |
| microgpt "about 200 lines"; grew from micrograd | Confirmed (199 newlines; Karpathy's post says the script is "the culmination of multiple projects (micrograd, ...)"). |
| Slice rules, quotes, `-0`, shallow copy, "between characters" | Confirmed, word for word. |
| `zip` shortest and `strict` (3.10); `max` `key`; `sum` start 0 | Confirmed. |
| Dict order since 3.7; `get`; tuple keys | Confirmed. |
| Default evaluated once ("Important warning"); lambda; `*args`, `**kwargs` | Confirmed. |
| Aliasing; in-place methods return `None`; `or` returns an operand; truth values | Confirmed. |
| `__init__`, `__repr__`, `__add__`, `__radd__`; `assert` and `-O`; type hints not enforced; generators; `with` for files | Confirmed. |
| 3.14 released 7 Oct 2025; t-strings; deferred annotations; 3.12 f-string quotes | Confirmed. |
| 3.12: no comprehension frame | Confirmed for list, dict, set. See Should fix 1. |
| MDN default parameters quote, truthy, `at`, `slice`, `Map`, `entries`, `toReversed`, `sort` | Pages open; quote verbatim. |
| Java `LinkedHashMap` insertion order | Confirmed. |
| PyTorch: authors, 3 Dec 2019, "Be Pythonic" listed first, "regular Python program" quote | Confirmed in the abstract page and PDF. |
| Octoverse 2024, 2025, 2026 dates and quotes | All verbatim. |
| All lesson cells' outputs and the prose numbers (7 pairs, cat 0.67 / mat 0.33, predict answers) | Reproduced on 3.14. |
| Break it 3 traceback block | Verbatim match on 3.14. |
| Glossary entries for this lesson (17) | No errors found. Examples are correct. |
| Resources listing this lesson | Open. See Should fix 6 and 7. minbpe date 2024-04-22 and GPT-4 claim confirmed. |
| Catch-up cards `python-*.md` (5) | No errors found; example outputs are correct. |
