# Verified claims sheet: "Just enough Python"

Compiled 25 December 2026. Every source below was opened on that date. "Page date" is the date the page itself shows; where a page shows none, only the retrieval date applies.

**How the checks were done.** Pages and raw files were fetched with `curl` and read as text. The Python documentation pages are the 3.14 branch; their titles read "Python 3.14.11 documentation" and their footers "Last updated on Dec 24, 2026 (16:28 UTC)". Every Python output quoted in the lesson was produced by running the snippet on a local Python 3.14.3. Nothing was installed. The site itself runs Pyodide 314.0.8 (Python 3.14.2, per `research/tech-and-viewinter.md`), so the Builder must confirm the outputs in the browser.

**Labels.** *Documented*: the source states it. *Ran*: output of a snippet run on Python 3.14.3. *Read from file*: read in the linked source file.

---

## 1. Python language rules (docs.python.org, 3.14 branch)

### 1.1 Slices

- **Claim.** A slice `s[i:j]` holds the items at positions `k` with `i <= k < j`; empty `i` is 0, empty `j` is `len(s)`; negatives have `len(s)` added; out-of-range values are clamped. *Documented.*
- **Quotes.** "The slice of s from i to j is defined as the sequence of items with index k such that i <= k < j." · "If i is omitted or None, use 0." · "If j is omitted or None, use len(s)." · "If i or j is less than -len(s), use 0." · "If i or j is negative, the index is relative to the end of sequence s: len(s) + i or len(s) + j is substituted. But note that -0 is still 0."
- **URL.** https://docs.python.org/3.14/library/stdtypes.html#common-sequence-operations · Page date 2026-12-24.
- **Claim.** With a step, positions are `i, i+k, i+2k…`, stopping before `j`. *Documented.* Quote: "the indices are i, i+k, i+2*k, i+3*k and so on, stopping when j is reached (but never including j)." Same URL.
- **Claim.** An out-of-range single index raises; an out-of-range slice does not. *Documented.* Quote: "However, out of range slice indexes are handled gracefully when used for slicing". The tutorial also shows `IndexError: string index out of range`. URL: https://docs.python.org/3.14/tutorial/introduction.html
- **Claim.** Indices can be pictured as sitting between items (the hand note). *Documented.* Quote: "One way to remember how slices work is to think of the indices as pointing between characters, with the left edge of the first character numbered 0." Same tutorial page.
- **Claim.** A slice returns a new list (a shallow copy). *Documented.* Quote: "All slice operations return a new list containing the requested elements. This means that the following slice returns a shallow copy of the list". Same tutorial page.
- **Ran.** With `ids = [5, 6, 5, 6, 7]`: `ids[1:]` → `[6, 5, 6, 7]`; `ids[:-1]` → `[5, 6, 5, 6]`; `ids[-2:]` → `[6, 7]`; `ids[1:-1]` → `[6, 5, 6]`; `ids[::2]` → `[5, 5, 7]`; `ids[3:99]` → `[6, 7]`; `ids[-1]` → `7`. `slice(-2, None).indices(6)` → `(4, 6, 1)`; `slice(None, None, -1).indices(6)` → `(5, -1, -1)`; `slice(1, 99).indices(6)` → `(1, 6, 1)`.

### 1.2 zip, enumerate, range, max, sorted

- **Claim.** `zip` stops at the shortest input, silently; `strict=True` raises; `strict` was added in 3.10. *Documented.* Quotes: "By default, zip() stops when the shortest iterable is exhausted. It will ignore the remaining items in the longer iterables" · "Unlike the default behavior, it raises a ValueError if one iterable is exhausted before the others" · "Without the strict=True argument, any bug that results in iterables of different lengths will be silenced, possibly manifesting as a hard-to-find bug in another part of the program." · "Changed in version 3.10: Added the strict argument." URL: https://docs.python.org/3.14/library/functions.html#zip
- **Claim.** `enumerate` gives `(count, value)` tuples starting at 0. *Documented.* Quote: "returns a tuple containing a count (from start which defaults to 0) and the values obtained from iterating over iterable." Same page, `#enumerate`.
- **Claim.** `max(..., key=f)`: `key` is a one-argument function; ties return the first. *Documented.* Signature shown as `max(iterable, /, *, key=None)`. Quotes: "The key argument specifies a one-argument ordering function like that used for list.sort()." · "If multiple items are maximal, the function returns the first one encountered." Same page, `#max`.
- **Claim.** `sorted` returns a new list and takes `key` and `reverse` as keyword arguments. *Documented.* Quote: "Return a new sorted list from the items in iterable. Has two optional arguments which must be specified as keyword arguments." Same page, `#sorted`.
- **Claim.** `sum` starts from 0. *Documented.* Signature `sum(iterable, /, start=0)`. Same page.
- **Ran.** `list(zip(ids, ids[1:]))` → `[(5, 6), (6, 5), (5, 6), (6, 7)]`. Counting gives `{(5, 6): 2, (6, 5): 1, (6, 7): 1}`; `max(counts, key=counts.get)` → `(5, 6)`; `max(counts)` → `(6, 7)`.

### 1.3 Dicts and tuples

- **Claim.** Dict order is insertion order, guaranteed since 3.7. *Documented.* Quotes: "Dictionaries preserve insertion order. Note that updating a key does not affect the order." · "Changed in version 3.7: Dictionary order is guaranteed to be insertion order. This behavior was an implementation detail of CPython from 3.6." URL: https://docs.python.org/3.14/library/stdtypes.html#mapping-types-dict
- **Claim.** `d.get(key, default)` never raises `KeyError`. *Documented.* Quote: "Return the value for key if key is in the dictionary, else default. If default is not given, it defaults to None, so that this method never raises a KeyError." Same page.
- **Claim.** Tuples can be dict keys; lists cannot. *Documented.* Quote: "dictionaries are indexed by keys, which can be any immutable type; strings and numbers can always be keys. Tuples can be used as keys if they contain only strings, numbers, or tuples … You can't use lists as keys". URL: https://docs.python.org/3.14/tutorial/datastructures.html#dictionaries

### 1.4 Comprehensions

- **Claim.** A list comprehension is an expression, a `for` clause, then optional `for`/`if` clauses. *Documented.* Quote: "A list comprehension consists of brackets containing an expression followed by a for clause, then zero or more for or if clauses." URL: https://docs.python.org/3.14/tutorial/datastructures.html#list-comprehensions
- **Ran.** `[x * 10 for x in ids if x > 5]` → `[60, 60, 70]`; `{x: x * x for x in ids}` → `{5: 25, 6: 36, 7: 49}`.

### 1.5 Functions

- **Claim.** A default value is evaluated once, at definition. *Documented.* Quote: "**Important warning:** The default value is evaluated only once. This makes a difference when the default is a mutable object such as a list, dictionary, or instances of most classes." ("Important warning:" is the part in bold.) URL: https://docs.python.org/3.14/tutorial/controlflow.html#default-argument-values
- **Claim.** `*name` receives a tuple of extra positional arguments, `**name` a dict of extra keyword arguments. *Documented.* Quote: "When a final formal parameter of the form **name is present, it receives a dictionary … containing all keyword arguments except for those corresponding to a formal parameter. This may be combined with a formal parameter of the form *name … which receives a tuple containing the positional arguments beyond the formal parameter list." Same page, `#keyword-arguments`.
- **Claim.** A lambda is limited to one expression. *Documented.* Quote: "They are syntactically restricted to a single expression. Semantically, they are just syntactic sugar for a normal function definition." Same page, `#lambda-expressions`.
- **Ran.** `def f(a, L=[]): L.append(a); return L` then `f(1)`, `f(2)` → second call returns `[1, 2]`. `g.__defaults__` → `([],)`.

### 1.6 Aliasing and mutability

- **Claim.** `y = x` does not copy a list. *Documented.* Quote: "Variables are simply names that refer to objects. Doing y = x doesn't create a copy of the list – it creates a new variable y that refers to the same object x refers to." URL: https://docs.python.org/3.14/faq/programming.html#why-did-changing-list-y-also-change-list-x
- **Claim.** In-place methods return `None`. *Documented.* Quote: "a method that mutates an object will return None to help avoid getting the two types of operations confused. So if you mistakenly write y.sort() thinking it will give you a sorted copy of y, you'll instead end up with None". Same FAQ entry.
- **Claim.** Python's own word for this is aliasing. *Documented.* Quote: "Objects have individuality, and multiple names (in multiple scopes) can be bound to the same object. This is known as aliasing in other languages." URL: https://docs.python.org/3.14/tutorial/classes.html
- **Ran.** `grid = [[0] * 3] * 2; grid[0][0] = 1` → `[[1, 0, 0], [1, 0, 0]]`, and `grid[0] is grid[1]` → `True`.

### 1.7 Truth values and None

- **Claim.** `None`, zero, and empty sequences and collections are false. *Documented.* Quote: "constants defined to be false: None and False · zero of any numeric type: 0, 0.0, 0j, Decimal(0), Fraction(0, 1) · empty sequences and collections: '', (), [], {}, set(), range(0)". URL: https://docs.python.org/3.14/library/stdtypes.html#truth-value-testing
- **Claim.** `or` returns one of its operands. *Documented.* Quote: "When used as a general value and not as a Boolean, the return value of a short-circuit operator is the last evaluated argument." URL: https://docs.python.org/3.14/tutorial/datastructures.html
- **Ran.** `0 or 5` → `5`.

### 1.8 Classes and special methods

- **Claim.** `__init__` runs automatically when an instance is made. *Documented.* Quote: "When a class defines an __init__() method, class instantiation automatically invokes __init__() for the newly created class instance." URL: https://docs.python.org/3.14/tutorial/classes.html#class-objects
- **Claim.** `__repr__` gives the text shown for an object. *Documented.* Quote: "Called by the repr() built-in function to compute the "official" string representation of an object. … If a class defines __repr__() but not __str__(), then __repr__() is also used when an "informal" string representation of instances of that class is required." URL: https://docs.python.org/3.14/reference/datamodel.html#object.__repr__
- **Claim.** `__add__` implements `+`; `__radd__` is tried when the left operand cannot do it. *Documented.* Quotes: "These methods are called to implement the binary arithmetic operations (+, -, *, @, /, //, %, divmod(), pow(), **, <<, >>, &, ^, |)." · "These functions are only called if the operands are of different types, when the left operand does not support the corresponding operation". URL: https://docs.python.org/3.14/reference/datamodel.html#emulating-numeric-types
- **Ran.** Without `__repr__`, `print(V(1))` → `<__main__.V object at 0x100a0a7b0>` (the address varies). `V().f(1)` on a method defined without `self` → `TypeError: V.f() takes 1 positional argument but 2 were given`.

### 1.9 f-strings

- **Claim.** A format specifier follows a colon; an integer width pads; `.3f` rounds. *Documented.* Quotes: "An optional format specifier can follow the expression." · "Passing an integer after the ':' will cause that field to be a minimum number of characters wide." URL: https://docs.python.org/3.14/tutorial/inputoutput.html#formatted-string-literals
- **Claim.** `>` right-aligns; `f` is fixed-point. *Documented.* Quotes: "Forces the field to be right-aligned within the available space (this is the default for numbers)." · "Fixed-point notation. For a given precision p, formats the number as a decimal number with exactly p digits following the decimal point." URL: https://docs.python.org/3.14/library/string.html#formatspec
- **Claim.** Since 3.12 an f-string can reuse its own quotes inside the braces. *Documented.* Quote: "Expression components inside f-strings can now be any valid Python expression, including strings reusing the same quote as the containing f-string". URL: https://docs.python.org/3.14/whatsnew/3.12.html (PEP 701 section).
- **Ran.** `f"{'cat':>6}|{0.6666:.2f}|{3:>4}|{1234567:,}"` → `   cat|0.67|   3|1,234,567`. `f"{'on':>5}|{0.5:.2f}|"` → `   on|0.50|`. `f"{1.0:.2}"` → `1.0`, `f"{1.0:.2f}"` → `1.00`.

### 1.10 assert

- **Claim.** `assert expr, msg` raises `AssertionError(msg)` when false, and is removed under `-O`. *Documented.* Quotes: "The extended form, assert expression1, expression2, is equivalent to `if __debug__: if not expression1: raise AssertionError(expression2)`" · "the built-in variable __debug__ is True under normal circumstances, False when optimization is requested (command line option -O). The current code generator emits no code for an assert statement when optimization is requested at compile time." URL: https://docs.python.org/3.14/reference/simple_stmts.html#the-assert-statement

### 1.11 Tracebacks

- **Claim.** The last line says what happened; the part before is the stack. *Documented.* Quotes: "The last line of the error message indicates what happened." · "The preceding part of the error message shows the context where the exception occurred, in the form of a stack traceback." URL: https://docs.python.org/3.14/tutorial/errors.html
- **Claim.** Since 3.12 a comprehension has no frame of its own in a traceback. *Documented.* Quote: "There is no longer a separate frame for the comprehension in tracebacks, and tracing/profiling no longer shows the comprehension as a function call." URL: https://docs.python.org/3.14/whatsnew/3.12.html (PEP 709 section).
- **Ran.** The Break it 3 cell, compiled under the name the site uses ("your code"), prints the traceback quoted in the lesson, character for character: frames at lines 11, 7 and 4, `~~~^^^` marker lines under the first and third source lines, then `KeyError: 'dog'`. The site shows the heading "KeyError on line 4" with the message "'dog' is not a key in that dict" (from `js/py/worker.js`), and this text under "Full traceback".

### 1.12 Generators, files, type hints

- **Claim.** A generator resumes where it left off. *Documented.* Quote: "Each time next() is called on it, the generator resumes where it left off (it remembers all the data values and which statement was last executed)." URL: https://docs.python.org/3.14/tutorial/classes.html#generators
- **Claim.** `with` closes a file even after an error. *Documented.* Quote: "It is good practice to use the with keyword when dealing with file objects. The advantage is that the file is properly closed after its suite finishes, even if an exception is raised at some point." URL: https://docs.python.org/3.14/tutorial/inputoutput.html#reading-and-writing-files
- **Claim.** Type hints are not enforced at run time. *Documented.* Quote: "The Python runtime does not enforce function and variable type annotations. They can be used by third party tools such as type checkers, IDEs, linters, etc." URL: https://docs.python.org/3.14/library/typing.html
- **Ran.** `scale("ab", 3)` with `x: float` hints → `ababab`.

### 1.13 Python 3.14 itself

- **Claim.** Python 3.14 was released on 7 October 2025. *Documented.* Quote: "Python 3.14 was released on 7 October 2025." URL: https://docs.python.org/3.14/whatsnew/3.14.html
- **Claim.** 3.14 adds template strings (`t"..."`) that return a `Template`, not a `str`. *Documented.* Quote: "They share the familiar syntax of f-strings but, unlike f-strings, return an object representing the static and interpolated parts of the string, instead of a simple str." Same page (PEP 750).
- **Claim.** 3.14 defers evaluation of annotations. *Documented.* Quote: "The annotations on functions, classes, and modules are no longer evaluated eagerly." Same page (PEP 649 and 749).
- **Claim.** The site's Python is Pyodide 314.0.8. Page title "Pyodide — Version 314.0.8". URL: https://pyodide.org/en/stable/index.html. Release date 2026-11-13 and "ships Python 3.14.2" are taken from `research/tech-and-viewinter.md`, not re-opened today.

### 1.14 A float detail that changed the exercise

- **Ran.** On Python 3.14, `sum([0.1] * 10)` is `1.0`, not `0.9999999999999999`: `sum()` of floats is more accurate than adding in a loop (a loop gives `0.9999999999999999`). So the classic "ten times 0.1" example cannot be used with `sum`. The step 6 check instead uses five probabilities `n / 22` for `n` in `(1, 3, 6, 6, 6)`, whose `sum` is `0.9999999999999999` on 3.14.3. The check computes the value it prints, so it stays correct if a platform gives exactly 1. Confirmed in the browser on 25 Dec 2026: Pyodide reports Python 3.14.2 and gives `0.9999999999999999` for that sum, `1.0` for `sum([0.1] * 10)`, and `/tmp` for `tempfile.gettempdir()`. `0.1 + 0.2` → `0.30000000000000004` (used in a hint).

---

## 2. JavaScript and Java comparisons

- **Claim.** JavaScript evaluates default parameters at call time, unlike Python. *Documented.* Quote: "The default argument is evaluated at call time. Unlike with Python (for example), a new object is created each time the function is called." URL: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/Default_parameters
- **Claim.** In JavaScript `[]` and `{}` are truthy. *Documented.* Quote: "all values are truthy except false, 0, -0, 0n, "", null, undefined, NaN, and document.all." The page lists `if ({})` and `if ([])` among truthy examples. URL: https://developer.mozilla.org/en-US/docs/Glossary/Truthy
- **Claim.** `Array.prototype.at()` accepts negative positions. *Documented.* Quote: "Negative integers count back from the last item in the array." URL: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/at
- **Claim.** `Array.prototype.slice()` accepts negative positions. *Documented.* Quote: "Negative index counts back from the end of the array". URL: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/slice
- **Claim.** A JavaScript `Map` keeps insertion order and compares object keys by identity. *Documented.* Quotes: "The Map object holds key-value pairs and remembers the original insertion order of the keys." · "for object keys, equality is based on object identity. They are compared by reference, not by value." URL: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map
- **Claim.** `Array.prototype.entries()` gives index and value pairs. *Documented.* Quote: "returns a new array iterator object that contains the key/value pairs for each index in the array." URL: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/entries
- **Claim.** `toReversed()` returns a reversed copy; `sort()` sorts in place and returns the array. *Documented.* Quotes: "It returns a new array with the elements in reversed order." · "sorts the elements of an array in place and returns the reference to the same array, now sorted." URLs: …/Array/toReversed and …/Array/sort on MDN.
- **Claim.** JavaScript has `Iterator.zip()`, but only since late 2026. *Documented.* Quote: "Baseline 2026 Newly available. Since December 2026, this feature works across the latest devices and browser versions." It stops at the shortest input by default: "\"shortest\" (default): The resulting iterator stops when one input iterable is exhausted." It also has a `"strict"` mode. URL: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Iterator/zip (opened 25 Dec 2026; added at the walk-through stage, after the claim check found "JavaScript has no zip" out of date).
- **Claim.** Java's `LinkedHashMap` iterates in insertion order. *Documented.* The class page describes its encounter order as "(insertion-order)". URL: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html
- **Stated without a source opened** (general knowledge of the languages, low risk): Java `ArrayList` is a growable list; Java integer division `7 / 2` is 3; Java and JavaScript have no operator overloading; Java records are value-like; JavaScript's `function*` is a generator function; Java's try-with-resources resembles `with`. Stage 4 may wish to confirm these.

---

## 3. Real AI code quoted in "In real models"

All lines are quoted character for character from the files below.

| File | Link (pinned to a commit) | Last commit to the file | Lines quoted |
|---|---|---|---|
| minbpe `base.py` | https://github.com/karpathy/minbpe/blob/29bee94abd4dcb2bc1f12c3426c5fea04f893baf/minbpe/base.py | 2024-02-19 | 20–21 |
| minbpe `basic.py` | https://github.com/karpathy/minbpe/blob/cf120a4eab2cd194d014320dd8d92ceb42487af9/minbpe/basic.py | 2024-02-18 | 21, 30, 35, 64 |
| nanoGPT `data/shakespeare_char/prepare.py` | https://github.com/karpathy/nanoGPT/blob/36c7db8c44486cb543dcdc101dcc897ffede6be9/data/shakespeare_char/prepare.py | 2023-03-08 | 19–20, 27, 30, 32–33, 39 |
| micrograd `engine.py` | https://github.com/karpathy/micrograd/blob/5bb639209a5217b543d899dfc23ea968252fa9c1/micrograd/engine.py | 2020-04-18 | 93–94 |
| microgpt `microgpt.py` (a gist) | https://gist.github.com/karpathy/8627fe009c40f57531cb18360106ce95 | created 2026-02-11 (from `research/state-of-ai-2026-12.md`; the gist API returned 502 today, the raw file and the page opened) | 19, 30, 39–41, 52, 80, 111, 164, 184 |

- **Line count of microgpt.** The raw file fetched today has 200 lines (199 newline characters; the last line has no newline). The research notes say "199 lines" and Karpathy's post says "about 200". The lesson says "about 200 lines".
- **Anthropic Python SDK README.** https://github.com/anthropics/anthropic-sdk-python/blob/main/README.md, last commit to the file 2026-12-20. The "Getting started" example is quoted from `message = client.messages.create(` to the closing bracket. "Requirements: Python 3.10+". Model id in the example: `claude-opus-5-6`. This link is to `main`, not pinned, because the lesson's right-now box describes the current README.
- **Anthropic streaming example.** https://platform.claude.com/docs/en/build-with-claude/streaming (fetched as `.md` today). The Python example with `with client.messages.stream(…) as stream:` and `for text in stream.text_stream:` is quoted exactly. The page shows no date.
- **Wording to keep honest.** The lesson says the `for` loop "receives the reply a piece at a time". It does not say `text_stream` is implemented as a generator; that was not checked.

## 4. "Where Python stands" (right-now box)

- **PyTorch.** Paszke et al., "PyTorch: An Imperative Style, High-Performance Deep Learning Library", arXiv 1912.01703, submitted 3 Dec 2019. Abstract: "We emphasize that every aspect of PyTorch is a regular Python program under the full control of its user." Section on design principles: "There are four main principles behind our choices: Be Pythonic Data scientists are familiar with the Python language, its programming model, and its tools. PyTorch should be a first-class member of that ecosystem." URL: https://arxiv.org/abs/1912.01703
- **Octoverse 2024** (published 2024-10-29). "In 2024, Python overtook JavaScript as the most popular language on GitHub". URL: https://github.blog/news-insights/octoverse/octoverse-2024/
- **Octoverse 2025** (published 2025-10-28). "for the first time, TypeScript overtook both Python and JavaScript in August 2025 to become the most used language on GitHub" · "Even still, Python remains dominant for AI and data science workloads" · "Python now powers nearly half of all new AI repositories (582,196; +50.7% YoY)". URL: https://github.blog/news-insights/octoverse/octoverse-a-new-developer-joins-github-every-second-as-ai-leads-typescript-to-1/
- **Octoverse 2026** (published 2026-10-28). "That order held in 2026, with TypeScript first, Python second, and JavaScript third." URL: https://github.blog/news-insights/octoverse/octoverse-commits-pushes-reach-new-highs-in-2026-as-developers-build-with-agents/

## 5. Optional viewing

- Karpathy, "The spelled-out intro to neural networks and backpropagation: building micrograd", https://www.youtube.com/watch?v=VMj-3S1tku0, published 2022-08-16 (page metadata), length 8,752 seconds. Chapter list read from the video description: "00:19:09 starting the core Value object of micrograd and its visualization". 19:09 is 1,149 seconds, hence `&t=1149s`. There is no Karpathy video on Python basics; this chapter is the nearest match, for step 5 only.

## 6. Decisions

- **No "In the wild" card.** The brief allowed one only for a solid, primary-sourced case. The evidence for "why AI work is done in Python" is survey and ranking data plus one design statement (PyTorch). None of it is a company's account of a problem, what it built and what happened, so it went into the text and the right-now box.
- **The Python Developers Survey 2026** (PSF and JetBrains, https://www.jetbrains.com/lp/python-developers-survey-2026/) was opened, but its headline numbers are drawn by script and read as "0%" in the fetched page. Nothing from it is used.

## Could not confirm

- The creation date of the microgpt gist (2026-02-11) was not re-confirmed today: the GitHub gist API returned 502. It is taken from the project's own research notes.
- Pyodide 314.0.8's release date (2026-11-13) and its exact Python version (3.14.2) are from the project's tech notes, not re-opened today. The lesson says only "Python 3.14" and "Pyodide 314.0.8".
- The Java statements listed at the end of section 2 were not opened.

---

## Widget and flow spec for the Builder

One file, `widgets/just-enough-python.js` (the lesson's front matter says `widget: just-enough-python`). It defines the custom element `<slice-play>` and registers two flows, `slice-steps` and `py-names`. Nothing is recorded; everything is computed from what the reader typed.

### `<slice-play id="slice-in">` (Play)

**Inputs.**
- "List": a text field, default `the cat sat on the mat`. Parse: drop an outer `[` `]` if present, split on commas and white space, strip quotes around each item, drop empty items, keep at most 12 (say so in a small note when more were typed). An item that is a whole number is shown bare (`5`); anything else is shown in quotes (`'cat'`).
- "Slice": a text field drawn inside `a[` … `]`, default `1:`. Accept, with optional spaces and an optional surrounding `a[` `]`: one whole number (a single position), or `start:stop`, or `start:stop:step`, where each part is an optional whole number that may be negative. Anything else: show "Write a slice such as 1:, :-1, -2: or ::2, or one position such as -1." A step of 0: show `ValueError: slice step cannot be zero` (Python's own message).
- Chips (buttons) that fill the slice field: `1:` `:-1` `-2:` `-2` `::2` `::-1` `2:99` `99`.

**Display.** A row of boxes, one per item. Positions are written on the edges between boxes, as in the lesson's first hand note: `0 … n` above, `-n … -1` below (no negative label under the right-most edge). Boxes that the slice returns are lit with the accent colour. With a step other than 1, a small 1, 2, 3 under each lit box shows the order in which they are taken. For a single position, the one box is lit.

**Read-out** (monospace, in an `aria-live="polite"` region), three lines:
1. The expression and Python's result as Python prints it: `a[1:]  →  ['cat', 'sat', 'on', 'the', 'mat']`. A single position gives one item (`'mat'`), or `IndexError: list index out of range`.
2. How it was worked out: `start 1, stop 6, step 1 → positions 1, 2, 3, 4, 5`. For one position: `position -1 → 6 + (-1) = 5`.
3. "In JavaScript:" step 1 gives `a.slice(1)`, `a.slice(0, -1)`, `a.slice(-2)`, `a.slice(2, 99)` (same numbers; an empty start with a stop is written as 0); one position ≥ 0 gives `a[k]`; one negative position gives `a.at(k)`; `::-1` gives `a.toReversed()`; any other step gives "no single call". For a position out of range add: "JavaScript gives undefined here; Python raises."

**Rule to implement** (this is exactly Python's `slice(start, stop, step).indices(n)`):

```
step = step ?? 1                      // 0 is an error
lower = step > 0 ? 0 : -1
upper = step > 0 ? n : n - 1
start = omitted ? (step > 0 ? lower : upper) : start < 0 ? max(start + n, lower) : min(start, upper)
stop  = omitted ? (step > 0 ? upper : lower) : stop  < 0 ? max(stop  + n, lower) : min(stop,  upper)
positions: for (i = start; step > 0 ? i < stop : i > stop; i += step)
one position k: if k < 0, k += n; if k < 0 or k >= n, IndexError
```

**`value`.** A getter that returns a JSON string, `{"items":["the","cat",…],"slice":"1:"}`. The element fires a bubbling `input` event on itself whenever either field or a chip changes, so `<flow-player input-from="#slice-in">` reads it again.

**Expected results**, for the default list `the cat sat on the mat` (6 items). All were produced by running Python 3.14.

| Slice | start, stop, step | Positions | Result |
|---|---|---|---|
| `1:` | 1, 6, 1 | 1 2 3 4 5 | `['cat', 'sat', 'on', 'the', 'mat']` |
| `:-1` | 0, 5, 1 | 0 1 2 3 4 | `['the', 'cat', 'sat', 'on', 'the']` |
| `-2:` | 4, 6, 1 | 4 5 | `['the', 'mat']` |
| `1:-1` | 1, 5, 1 | 1 2 3 4 | `['cat', 'sat', 'on', 'the']` |
| `::2` | 0, 6, 2 | 0 2 4 | `['the', 'sat', 'the']` |
| `::-1` | 5, -1, -1 | 5 4 3 2 1 0 | `['mat', 'the', 'on', 'sat', 'cat', 'the']` |
| `::-2` | 5, -1, -2 | 5 3 1 | `['mat', 'on', 'cat']` |
| `2:99` | 2, 6, 1 | 2 3 4 5 | `['sat', 'on', 'the', 'mat']` |
| `-99:2` | 0, 2, 1 | 0 1 | `['the', 'cat']` |
| `4:1:-1` | 4, 1, -1 | 4 3 2 | `['the', 'on', 'sat']` |
| `:-1:2` | 0, 5, 2 | 0 2 4 | `['the', 'sat', 'the']` |
| `3:1` | 3, 1, 1 | none | `[]` |
| `-2` | one position: 6 + (-2) = 4 | 4 | `'the'` |
| `-1` | one position: 5 | 5 | `'mat'` |
| `99` | one position | none | `IndexError: list index out of range` |

In the read-out, show a stop of -1 with a negative step as "before the first item", not as "-1", because -1 typed by the reader means something else.

Width: at 390 px the boxes may wrap into rows of 6 or scroll sideways. Both fields and all chips must work from the keyboard.

### Flow `slice-steps` (Play, `input-from="#slice-in"`)

Input: the JSON string above; with no input, use the defaults. Throw `new Error("Write a slice such as 1: or :-1.")` for input that cannot be read. `code` shown beside the flow: line 1 `a = [...]` with the reader's list, line 2 `result = a[<their slice>]`.

Steps, in order. Steps 3 and 4 appear only when they apply.
1. **The list.** Caption: "a has 6 items. Positions run 0 to 6 along the edges; from the right they are -6 to -1." Render the boxes and both rows of edge numbers. `data`: each box is clickable and shows `{position, from the right, item}`.
2. **Fill in what was left out.** Three small boxes `start`, `stop`, `step` showing what was typed, then the filled values. Caption, for `-2:`: "stop was left empty, so it becomes 6, the length. step was left empty, so it is 1." When nothing was left out: "Nothing was left out."
3. **Negative numbers** (only if start or stop is negative). `ask` before the step is drawn: "a has 6 items. Which position does -2 stand for?", `kind: 'number'`, `accept: 4` (that is, n + the value), `reveal: "6 + (-2) = 4. A negative number counts from the right."` Then the `start` or `stop` box changes to the new number and that edge lights up.
4. **Past the end** (only if a value was moved to an end). Caption, for `2:99`: "99 is past the end, so it becomes 6. A slice never raises an error."
5. **Walk**, one step per position taken: caption "Position 4 comes before stop (6): take 'the'." The box lights and a copy of the item moves into a result row underneath (keep ids stable, such as `r4`, so it animates). At most 8 walk steps; fold any remainder into one step. On the step before the last item is taken, `ask`: "How many items will the result have?", `kind: 'number'`, `accept:` the count. The count must not be in the previous step's `data`.
6. **Result.** Caption: "The next position is 6, which is stop, and stop is not included. Result: ['the', 'mat']. a is unchanged: a slice is a new list."

For one position: step 1, then step 3 if it is negative (same question), then "Position 5 holds 'mat'. One position gives one item, not a list." If it is out of range: "There is no position 99. One position past the end raises IndexError. A slice would have stopped at the end instead." For an empty result, replace steps 5 and 6 with: "start (3) does not come before stop (1), so nothing is taken. Result: []".

Number to verify: default list with `-2:` gives 6 steps (list, fill, negative, two walk steps, result), the first question's answer is 4 and the second's is 2.

### Flow `py-names` (The idea, `input-from="#names-list"`)

The source is a plain text input in the lesson, default `[1, 2, 3]`. Parse as for the list above; allow 1 to 6 items; otherwise throw `new Error("Write a short list such as [1, 2, 3].")`.

`code`, with line 1 showing the reader's list:

```
a = [1, 2, 3]
b = a
b.append(99)
c = a[:]
c.append(100)
print(a)
```

Steps (each sets `line`):
1. Line 1. "a is a name for a new list." A name tag `a` on the left with an arrow to one list box (`id: 'L1'`) holding the items.
2. Line 2. "b = a makes no new list. b is a second name for the same one." A second name tag `b` with an arrow to the same box. `why`: "a is b is True."
3. Line 3. `ask` first: "b.append(99) runs. How many items does a have now?", `kind: 'number'`, `accept:` n + 1 (4 for the default), `reveal: "4. a and b are one list, so a sees the 99 too."` Then the box grows by one cell, 99, lit.
4. Line 4. "a[:] is a slice of everything, and a slice is a new list. c is a name for the copy." A second list box (`id: 'L2'`) appears with the same items, and a name tag `c` points to it.
5. Line 5. `ask` first: "c.append(100) runs. Is 100 now in a?", `choices: ['Yes', 'No']`, `accept: 'No'`, `reveal: "No. c is a separate list. Only b.append changed a."` Then `L2` grows by one cell, 100.
6. Line 6. "print(a) shows [1, 2, 3, 99]." Show that output line.

`data` on every step: the name tags are clickable and show the list they point to; the last step also has `"a is b": true` and `"a is c": false`. Expected end state for `[1, 2, 3]`: `a` and `b` are `[1, 2, 3, 99]`, `c` is `[1, 2, 3, 99, 100]`.

Narrow layout for both flows: stack top to bottom; name tags above the list boxes.

### Cells the Builder should run by hand

All 19 cells were run locally as snippets (solution and check; untouched starter and check; plain examples): 10 checked cells pass with the solution and fail untouched with `NameError: name '____' is not defined`; 8 plain cells run; `b3-cell` (`expect-error`) raises `KeyError: 'dog'`. `i-unroll` has `trace`: its Step through should show the loop filling `out` with 60, 60, 70.

---

## Notes for later stages

Added at the walk-through stage, 25 December 2026.

- **Moved links.** `docs.python.org/3.14/library/stdtypes.html` and `.../library/functions.html` now redirect (301) to `.../3.14/builtins/stdtypes.html` and `.../3.14/builtins/functions.html`; the anchors `#mapping-types-dict` and `#zip` exist on the new pages. The three Octoverse posts now live at `blog.github.com/news-insights/...`. The lesson links to the new addresses. The quotes in sections 1 and 4 above are unchanged.
- **Cell ids changed** when the core was cut to fit 20 minutes: `s5-class` is now `d-class` (Go deeper), `s6-show` is `s5-show`, `s7-yours` is `s6-yours`, `b3` is `b2`, the old `b2-cell` is `d-grid` (Go deeper), `play-scratch` is `d-slices`, `i-zip` is `d-unpack`, `i-unroll` is `d-unroll`. New questions: `i-pairs`, `i-comp`.
- **Outputs run in the page's Python (3.14.2) for the new text.** The `i-pairs` loop prints `0 ada bo` and `1 bo cy`. `d-grid` with its second line uncommented prints `[[1, 0, 0], [0, 0, 0]]` and `False`. `b1-cell` with both calls changed to `remember_fixed` prints `['the']` and `['cat']`.
- **`RecursionError`.** The page's Python now stops recursion at 200 calls (`js/py/worker.js`), so an `__add__` that returns `self + other` raises `RecursionError: maximum recursion depth exceeded`, as the hints and the bugs table say.
- **A generator expression keeps its own traceback entry** on 3.14 (`in <genexpr>`), from the claim check. The lesson now says "a list, dict or set comprehension" where it says the entry is gone.
