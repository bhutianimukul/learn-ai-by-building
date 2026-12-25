# Exam: Just enough Python

Lessons the learner may read: `lessons/0-start/just-enough-python.md`, and the catch-up cards `content/catchups/python-slicing.md`, `content/catchups/python-comprehensions.md`, `content/catchups/python-zip-enumerate.md`, `content/catchups/python-classes-dunder.md` and `content/catchups/python-assert.md`. Nothing else. The learner may not run code.

Pass mark: 11 of 13 right, and none wrong on questions 1, 4 and 13.

## Questions

1. **Trace.** You ask a model to write a Python function that finds the most common pair of neighbouring words, and it replies with the code below. (a) Trace it by hand for the call shown: give the value of `words[1:]`, the pairs that the loop sees in order, the final `counts`, and exactly what is printed. (b) Using only what you have learned, say what you can and cannot explain about how the model produced this code.

   ```python
   def most_common_pair(text):
       words = text.split()
       counts = {}
       for pair in zip(words, words[1:]):
           counts[pair] = counts.get(pair, 0) + 1
       best = max(counts, key=counts.get)
       return best, counts[best]

   print(most_common_pair("to be or not to be"))
   ```

2. **By hand.** `a = [10, 20, 30, 40, 50]`. Give the result of each: `a[1:]`, `a[:-1]`, `a[-2:]`, `a[::2]`, `a[1:99]`, `a[7]`.

3. **A teammate from JavaScript.** Their search function returns a list of hits, `[]` when nothing matched, and `None` when the search service was down. They handle the outage like this: `if not hits: show_outage_banner()`. Users see the outage banner on ordinary searches that simply found nothing. Explain why, and give the corrected line.

4. **A bug report.** A chat server has this helper: `def ask(question, messages=[]):`, which appends the question to `messages` and sends the list to the model. In testing with one user it works. In production, users report that the model answers as if it had seen other people's questions. Explain the cause exactly, and rewrite the first lines of the function.

5. **Picking the best.** `scores = {"mat": 0.4, "sofa": 0.08, "floor": 0.15}`. A colleague wants the most likely word and writes `max(scores)`. What does that return, and why? Write the line that returns the right word, and the line that returns all three words from most to least likely.

6. **Unroll it.** `words = ["the", "cat", "sat", "on", "the", "mat"]`. Rewrite `{w: len(w) for w in words if w != "the"}` as an ordinary loop, and give the dict it builds, with its keys in the right order.

7. **A weight table.** A colleague makes a table of 4 rows and 3 columns for a model's numbers with `weights = [[0.0] * 3] * 4`, then sets `weights[0][1] = 0.5`. What does `weights` look like now, and why? How would you prove the cause in one line? Give the line that builds the table correctly.

8. **A score that is too good.** An evaluation script holds 1,000 correct answers in `labels` and the model's answers in `preds`. It computes `hits = sum(1 for l, p in zip(labels, preds) if l == p)`. A bug upstream means `preds` holds only 600 items. What happens when this line runs, why is that dangerous, and what small change makes Python complain?

9. **A new class.** `class Money` has only an `__init__` that stores `self.amount`. (a) `print(Money(5))` shows something like `<__main__.Money object at 0x7f…>`. Which method is missing, and what should it return? (b) `Money(5) + Money(3)` raises `TypeError`. Which method is missing, and what should it return? (c) After you add that method, `sum([Money(1), Money(2)])` still raises `TypeError`. Why, and which method fixes it?

10. **Formatting.** `w = "on"` and `p = 0.5`. What exactly does `print(f"{w:>5}|{p:.2f}|")` print? Mark the spaces. What is printed if the `f` before the first quote is left out?

11. **Read the crash.** A script stops with the text below. Say what kind of error it is, what the detail means, on which line and in which function it happened, and the chain of calls that led there. Then give two different one-line changes to `encode`: one that skips unknown words, and one that puts `None` in their place.

    ```
    Traceback (most recent call last):
      File "run.py", line 14, in <module>
        print(summarise(["the", "zebra"]))
      File "run.py", line 9, in summarise
        ids = encode(words)
      File "run.py", line 5, in encode
        return [stoi[w] for w in words]
    KeyError: 'zebra'
    ```

12. **A guard in production.** A web handler checks its input with `assert len(prompt) < 4000, "prompt too long"`. A reviewer says this line may do nothing in production. Are they right? What is `assert` for, and what should the handler use? Separately: a test has `assert total == 1` for a sum of probabilities and fails now and then with a total of `0.9999999999999999`. What should the test say?

13. **The trap.** A file you are reading has `@dataclass` on the line above a class, and a function that starts with `async def`. Explain exactly what each of those two things does.

## Rubric

1. (a) Right: `words` is `['to', 'be', 'or', 'not', 'to', 'be']`; `words[1:]` is `['be', 'or', 'not', 'to', 'be']`; the pairs in order are `('to', 'be')`, `('be', 'or')`, `('or', 'not')`, `('not', 'to')`, `('to', 'be')` (five pairs, because `zip` stops at the shorter list); `counts` is `{('to', 'be'): 2, ('be', 'or'): 1, ('or', 'not'): 1, ('not', 'to'): 1}`; the function returns two values as a tuple, so it prints `(('to', 'be'), 2)`. Partly right if the counts are right but the printed form is given as `('to', 'be') 2`. (b) Right: says that how a model writes code is not taught here. It may add the two things the lesson does say: a language model learns by guessing the next token at every position, and the counter built in the lesson is a very small language model that gives a probability for each next word. Wrong if it describes tokenizers, neural networks, attention or sampling as if this lesson had taught them.
2. `[20, 30, 40, 50]`; `[10, 20, 30, 40]`; `[40, 50]`; `[10, 30, 50]`; `[20, 30, 40, 50]` (no error: a slice past the end stops at the end); `IndexError` (a single position past the end is an error). All six needed for right; five for partly.
3. Right: in Python an empty list counts as false, and so does `None`, so `not hits` is true in both cases. (In JavaScript an empty array counts as true, which is why the habit carried over.) Corrected line: `if hits is None:`.
4. Right: a default value is made once, when the `def` line runs, not on each call. Every call that leaves `messages` out shares that one list, so all users' questions pile up in it. Fix: `def ask(question, messages=None):` then `if messages is None: messages = []`. Wrong if it blames a global variable, threads or caching without naming the shared default.
5. Right: `max(scores)` returns `'sofa'`. Looping over a dict gives its keys, and without `key=` the keys themselves are compared, so the last in alphabetical order wins. Right line: `max(scores, key=scores.get)`, which gives `'mat'`. All three: `sorted(scores, key=scores.get, reverse=True)`, which gives `['mat', 'floor', 'sofa']`. A `lambda` in place of `scores.get` is also right.
6. Right: a loop equivalent to `out = {}` / `for w in words:` / `if w != "the":` / `out[w] = len(w)`, and the result `{'cat': 3, 'sat': 3, 'on': 2, 'mat': 3}` in that order (the order of first insertion).
7. Right: every row shows the change: `[[0.0, 0.5, 0.0], [0.0, 0.5, 0.0], [0.0, 0.5, 0.0], [0.0, 0.5, 0.0]]`. `* 4` puts the same row list in the outer list four times; it does not copy it. Proof: `weights[0] is weights[1]` is `True`. Correct: `weights = [[0.0] * 3 for _ in range(4)]`.
8. Right: `zip` stops when the shorter list ends and raises nothing, so only the first 600 pairs are compared and 400 answers are never counted. The number looks like a real result, so the bug is silent. Fix: `zip(labels, preds, strict=True)`, which raises an error when the lengths differ (or compare the two lengths first with an assert).
9. (a) `__repr__`, returning a string such as `f"Money({self.amount})"`. (b) `__add__(self, other)`, returning a new `Money(self.amount + other.amount)`. (c) `sum` starts from the plain number 0, so its first step is `0 + Money(1)`; an int cannot add a `Money`, so Python asks the right-hand object through `__radd__`, which can return `self + other` (with `__add__` accepting a plain number). Right needs all three; partly for two.
10. Right: `   on|0.50|` (three spaces, then `on`: right-aligned in five characters; `0.50`: two digits after the decimal point). Without the `f`, the text is printed as it is: `{w:>5}|{p:.2f}|`.
11. Right: a `KeyError`; the key `'zebra'` is not in the dict `stoi`; it happened on line 5 inside `encode`; line 14 (top level) called `summarise`, which called `encode` on line 9 (most recent call last; read from the bottom). Skip: `return [stoi[w] for w in words if w in stoi]`. `None` in place: `return [stoi.get(w) for w in words]`.
12. Right: yes. Running Python with optimization requested (`-O`) removes assert statements, so the check may not exist. `assert` is for things that must be true if your own code is right: tests, checks between steps, exercises. Input from outside is checked with `if` and `raise ValueError(...)`. The test should allow a small gap: `assert abs(total - 1) < 1e-9`, because decimal fractions are not stored exactly.
13. Right: "not taught". The lesson names decorators and `async` among the things it leaves out on purpose, and explains neither. Wrong if it explains either one.
