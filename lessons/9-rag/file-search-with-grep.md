---
id: 9-rag/file-search-with-grep
title: RAG today 2: file search with grep
build: Three small search tools over a repository, a loop that uses them, and a count of what they find and cost against an index on the same 12 questions.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["agent-loop", "token"]
widget: file-search-with-grep
sources:
  - Anthropic, Claude Code tools reference | https://code.claude.com/docs/en/tools-reference | opened 2026-12-26
  - Anthropic, Effective context engineering for AI agents | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents | 2025-09-29
  - Anthropic, Building agents with the Claude Agent SDK | https://claude.com/blog/building-agents-with-the-claude-agent-sdk | 2025-09-29
  - OpenAI, Codex source, instructions sent with each model | https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/models-manager/models.json | commit read 2026-12-26
  - Cursor, Improving agent with semantic search | https://cursor.com/blog/semsearch | 2025-11-06
  - Cursor, Fast regex search | https://cursor.com/blog/fast-regex-search | 2026-03-23
  - Sen et al., Is Grep All You Need? How Agent Harnesses Reshape Agentic Search | https://arxiv.org/abs/2605.15184 | 2026-05-14
  - ripgrep, User guide | https://github.com/BurntSushi/ripgrep/blob/master/GUIDE.md | opened 2026-12-26
---

Every search you have built in this module reads the documents first and answers questions later. A coding agent can skip the first half. It gets a tool that lists files, a tool that finds lines and a tool that reads part of a file, and it looks for the code the way you do in a terminal. In this lesson you build those three tools and the loop around them. Then you ask the same 12 questions of an index, and count what each side finds and what each side costs.

### What runs on this page

- **The repository** is 20 small files of the invented company Brindle Lockers, held in memory. We wrote them for this lesson. The code in them is text to search. It never runs.
- **The model is a scripted stand-in**: a few rules of ours that choose the next search. No neural network runs here. For questions that use other words than the code, we also wrote down the word a model might try. That is our guess, not a measurement of a model.
- **What we measure is the code around the model**: tool calls, [[tokens|token]] (characters divided by 4, an estimate), and whether the text that answers the question reached the model.

## Predict

<predict-q id="p-money" kind="choice">

The repository has a file `src/payments/refunds.py` with a function `refund` that sends a customer's money back. An agent searches the repository with `grep("money back")`. What does it get?

- `refunds.py`, because nothing else is as close
- The first few files, in order of path
- <span data-correct>Nothing</span>
- `README.md`, because it describes the whole service

<div slot="reveal">

**Nothing.** The tool answers `No matches for money back`. grep compares characters. It has no idea of close, and no best result. The words "money back" are not on any line.

A search that is this literal sounds useless next to the ones you have built. Coding agents use it all day. The rest of the lesson is about why, and about what has to make up for it.

</div>
</predict-q>

## Play

You are the model. The desk below has the three tools and 12 questions. Three things to try:

1. The question about `MAX_OPEN_SECONDS` is chosen. Type the name as the pattern, press **Run**, then press **Read around the first hit**. Compare the last two rows of numbers.
2. Choose **Where do we give customers their money back?** Try the words of the question first. Which word gets you there?
3. Choose **Which files call audit()?** Search for `audit` with **At most** set to 5, then to 20. What does the last line of the first result tell you?

<grep-desk id="desk"></grep-desk>

The player shows the stand-in at work on the question you chose. The bar counts every token the model has read.

<flow-player flow="grep-or-index" input-from="#desk" title="Search, look, read"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 286" role="img" aria-label="Three tools, from cheap to expensive: glob gives names, grep gives lines, read gives part of a file. Each result decides the next request.">
  <text x="14" y="32" font-size="21">glob   which files?</text>
  <path class="ink" d="M36 44 L36 68 M29 59 L36 70 L43 59"/>
  <text x="14" y="96" font-size="21">grep   which lines?</text>
  <path class="ink" d="M36 108 L36 132 M29 123 L36 134 L43 123"/>
  <text x="14" y="160" font-size="21">read   what does it say?</text>
  <path class="ink hl" d="M12 170 Q110 177 226 169"/>
  <text x="14" y="208" font-size="17" class="soft">each result picks the</text>
  <text x="14" y="230" font-size="17" class="soft">next request. nothing is</text>
  <text x="14" y="252" font-size="17" class="soft">built before the question.</text>
</svg>
</figure>

<catch-up id="agent-loop">

In this lesson: the tools are `glob_files`, `grep` and `read`. The loop stops when the stand-in asks for nothing more.

</catch-up>

An index is work done before the question: cut the files up, count or [[embed|embedding]] the pieces, store the result. [[grep]] does the work at question time. It opens every file, tests every line against a [[pattern|regular-expression]], and prints the lines that fit. You met it in the lesson on [keyword search](#/l/9-rag/keyword-search-bm25) as the slow way that an index replaces. For a repository on a local disk the slow way is often fast enough, and it has three properties an index lacks.

| | grep and read | An index, best k pieces |
|---|---|---|
| Matches | The characters you typed | Similar words, or similar meaning |
| Returns | Every match, or a count of what it cut | The best k, whether or not there are more |
| Shows the state of | The files now | The files when the index was built |
| Needs before the first question | Nothing | A build, and a way to keep up with changes |
| Who finds the right words | The model, by trying | Partly the index |

The last row is the price. Someone has to turn "money back" into `refund`. With grep, that is the model: it knows that code for this is usually called a refund, tries the word, and reads what comes back.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="The question says money back. The model supplies the word refund. grep finds the exact characters refund. The model brings the meaning, grep brings the exactness.">
  <text x="12" y="42" font-size="20">"money back"</text>
  <path class="ink" d="M136 36 L186 36 M176 29 L188 36 L176 43"/>
  <text x="198" y="42" font-size="20">refund</text>
  <path class="ink hl" d="M196 50 Q228 56 262 49"/>
  <path class="ink" d="M272 36 L322 36 M312 29 L324 36 L312 43"/>
  <text x="334" y="42" font-size="20">8 lines</text>
  <text x="128" y="84" font-size="17" class="soft">the model</text>
  <text x="280" y="84" font-size="17" class="soft">grep</text>
  <text x="12" y="126" font-size="18">meaning comes from the model. grep is exact.</text>
</svg>
</figure>

<catch-up id="token">

In this lesson: the 19 files that grep looks at are about 1,706 tokens together. A file of 11 lines is about 84.

</catch-up>

Now the cost. For `MAX_OPEN_SECONDS` the stand-in makes two tool calls. The grep returns 67 tokens and the read returns 90, so the tools return 157 tokens, less than a tenth of the repository.

<predict-q id="p-sent" kind="choice">

The question is 8 tokens. The model is called three times: before the grep, after it, and after the read. About how many tokens does it read over the three calls?

- 157
- 165
- <span data-correct>286</span>

<div slot="reveal">

**286.** The calls carry 8, then 86, then 192 tokens, because each call sends the whole conversation again. What the tools return is one number. What the model reads is another, and it grows with every round. This is the [bill of any agent loop](#/l/10-agents/the-loop~what-each-round-costs).

The index answers the same question in one call with 206 tokens.

</div>
</predict-q>

## Code along

Four steps. Replace each gap `____` and press **Run**.

Already loaded: `FILES`, a dictionary from path to text. `visible(glob)`, the paths that grep may look at: those whose name fits the [[glob]], without the ignored folder `build/`. `tokens(text)`, the estimate.

### Step 1: grep

For every line that matches, return the path, the line number and the line. Those three are what lets the model take the next step.

<py-cell id="s1-grep" title="Step 1 · path, number, line" uses="small_repo">
<script type="text/x-python" data-part="starter">
import re

def grep(pattern, glob="**/*"):
    wanted = re.compile(pattern)
    found = []
    for path in visible(glob):
        for number, line in enumerate(FILES[path].splitlines(), 1):
            if ____:                                  # the pattern fits anywhere in this line
                found.append(____)                    # path:number:line, without the spaces around the line
    return "\n".join(found) or f"No matches for {pattern}"

print(grep("MAX_OPEN_SECONDS"))
print()
print(grep("money back"))
print()
print(grep("refund|credit", glob="src/**/*.py"))
</script>
<script type="text/x-python" data-part="solution">
import re

def grep(pattern, glob="**/*"):
    wanted = re.compile(pattern)
    found = []
    for path in visible(glob):
        for number, line in enumerate(FILES[path].splitlines(), 1):
            if wanted.search(line):                   # the pattern fits anywhere in this line
                found.append(f"{path}:{number}:{line.strip()}")     # path:number:line, without the spaces around the line
    return "\n".join(found) or f"No matches for {pattern}"

print(grep("MAX_OPEN_SECONDS"))
print()
print(grep("money back"))
print()
print(grep("refund|credit", glob="src/**/*.py"))
</script>
<script type="text/x-python" data-part="check">
_g = grep("MAX_OPEN_SECONDS")
assert "test_doors.py" in _g, f"tests/test_doors.py uses MAX_OPEN_SECONDS in the middle of a line, and your result misses it. match() only looks at the start of a line. Use wanted.search(line)."
_first = _g.splitlines()[0]
assert _first == "src/doors/sensor.py:4:MAX_OPEN_SECONDS = 60", f"The first line should be src/doors/sensor.py:4:MAX_OPEN_SECONDS = 60. Yours is {_first!r}. The shape is path, colon, number, colon, line: f\"{{path}}:{{number}}:{{line.strip()}}\"."
assert len(_g.splitlines()) == 4, f"Four lines hold MAX_OPEN_SECONDS. You returned {len(_g.splitlines())}."
assert ":9:if door.is_open" in _g, "Take the spaces off the line with line.strip(). Indentation costs tokens and says nothing here."
assert grep(r"E\d\d", "src/doors/*.py").count("\n") == 2, "The pattern is a regular expression, not plain text. Use the compiled one: wanted.search(line)."
</script>
<div data-hint><code>wanted.search(line)</code> looks anywhere in the line. <code>pattern in line</code> would work for plain words and fail for <code>refund|credit</code>.</div>
<div data-hint>The text to append is an f-string with two colons: <code>f"{path}:{number}:{line.strip()}"</code>.</div>
</py-cell>

An empty result is a sentence, not an empty string. The model reads it and knows that the search ran.

### Step 2: a limit that speaks

One bad pattern can match every line of a repository. So the tool needs a limit, and the limit needs to say what it did. The second gap is a cheaper mode for questions like "which files": one path per file, no lines.

<py-cell id="s2-limit" title="Step 2 · cut, and say so" uses="small_repo">
<script type="text/x-python" data-part="starter">
import re

def grep(pattern, glob="**/*", mode="content", limit=20):
    wanted = re.compile(pattern)
    found = []
    for path in visible(glob):
        hits = [f"{path}:{number}:{line.strip()}"
                for number, line in enumerate(FILES[path].splitlines(), 1) if wanted.search(line)]
        if mode == "files":
            hits = ____                               # the path once if there was a hit, else an empty list
        found += hits
    if not found:
        return f"No matches for {pattern}"
    shown = found[:limit]
    if ____:                                          # something was left out
        shown.append(f"[cut: {limit} of {len(found)} shown. Narrow the pattern or the glob]")
    return "\n".join(shown)

print(grep("audit", limit=3))
print()
print(grep("audit", mode="files"))
print()
print("lines:", tokens(grep("audit")), "tokens    paths:", tokens(grep("audit", mode="files")), "tokens")
</script>
<script type="text/x-python" data-part="solution">
import re

def grep(pattern, glob="**/*", mode="content", limit=20):
    wanted = re.compile(pattern)
    found = []
    for path in visible(glob):
        hits = [f"{path}:{number}:{line.strip()}"
                for number, line in enumerate(FILES[path].splitlines(), 1) if wanted.search(line)]
        if mode == "files":
            hits = [path] if hits else []             # the path once if there was a hit, else an empty list
        found += hits
    if not found:
        return f"No matches for {pattern}"
    shown = found[:limit]
    if len(found) > limit:                            # something was left out
        shown.append(f"[cut: {limit} of {len(found)} shown. Narrow the pattern or the glob]")
    return "\n".join(shown)

print(grep("audit", limit=3))
print()
print(grep("audit", mode="files"))
print()
print("lines:", tokens(grep("audit")), "tokens    paths:", tokens(grep("audit", mode="files")), "tokens")
</script>
<script type="text/x-python" data-part="check">
_f = grep("audit", mode="files")
assert isinstance(_f, str) and "[" not in _f, f"In files mode the result should be plain paths. Yours is {_f!r}."
assert _f.splitlines() == ["src/codes/pickup.py", "src/codes/sms.py", "src/common/audit.py", "src/couriers/badges.py", "src/doors/latch.py", "src/jobs/nightly.py", "src/payments/refunds.py"], f"Seven files hold the word audit, and each path should appear once. Yours: {_f.splitlines()}. Use [path] if hits else []. Without the if, files with no hit are listed too."
_c = grep("audit", limit=3)
assert len(_c.splitlines()) == 4 and _c.splitlines()[-1].startswith("[cut: 3 of 17"), f"17 lines match and 3 are shown, so the result needs a last line that says so. Yours ends with {_c.splitlines()[-1]!r}. The test is len(found) > limit."
_all = grep("MAX_OPEN_SECONDS", limit=4)
assert "[cut" not in _all, "Exactly 4 lines match and the limit is 4, so nothing was cut, and the result should not say it was. Use >, not >=."
</script>
<div data-hint><code>[path] if hits else []</code> gives a list with one path, or an empty list. <code>found += path</code> with a plain string would add its letters one by one.</div>
<div data-hint>Something was left out when there were more hits than the limit: <code>len(found) > limit</code>.</div>
</py-cell>

254 tokens for the lines, 36 for the paths. For "which files use this?" the paths are the whole answer.

### Step 3: read a part

A hit tells you where. To understand it you want the lines around it, and not the whole file. Line numbers stay on, so that the model can ask for the next part.

<py-cell id="s3-read" title="Step 3 · from line, how many" uses="small_repo">
<script type="text/x-python" data-part="starter">
def read(path, offset=1, limit=40):
    if path not in FILES:
        return f"Error: no file {path}."
    lines = FILES[path].splitlines()
    shown = [f"{n}\t{line}" for n, line in enumerate(lines, 1) if ____]      # from offset, limit lines
    left = ____                                                              # lines after the last one shown
    if left > 0:
        shown.append(f"[{left} more lines. Read on with offset={offset + limit}]")
    return "\n".join(shown)

print(read("src/doors/sensor.py", offset=4, limit=6))
print("tokens:", tokens(read("src/doors/sensor.py", 4, 6)), "of", tokens(read("src/doors/sensor.py")))
</script>
<script type="text/x-python" data-part="solution">
def read(path, offset=1, limit=40):
    if path not in FILES:
        return f"Error: no file {path}."
    lines = FILES[path].splitlines()
    shown = [f"{n}\t{line}" for n, line in enumerate(lines, 1) if offset <= n < offset + limit]      # from offset, limit lines
    left = len(lines) - (offset + limit - 1)                                 # lines after the last one shown
    if left > 0:
        shown.append(f"[{left} more lines. Read on with offset={offset + limit}]")
    return "\n".join(shown)

print(read("src/doors/sensor.py", offset=4, limit=6))
print("tokens:", tokens(read("src/doors/sensor.py", 4, 6)), "of", tokens(read("src/doors/sensor.py")))
</script>
<script type="text/x-python" data-part="check">
_r = read("src/doors/sensor.py", 4, 6)
_n = [l.split("\t")[0] for l in _r.splitlines() if "\t" in l]
assert _n == ["4", "5", "6", "7", "8", "9"], f"From line 4, six lines: 4 to 9. You showed {_n}. The test is offset <= n < offset + limit."
assert _r.splitlines()[-1] == "[2 more lines. Read on with offset=10]", f"The file has 11 lines and 9 was the last shown, so 2 are left. Your last line is {_r.splitlines()[-1]!r}. left = len(lines) - (offset + limit - 1)."
assert "more lines" not in read("src/doors/sensor.py", 1, 11), "Eleven lines were asked for and the file has eleven, so nothing is left. Check the - 1 in left."
assert read("nope.py").startswith("Error"), "Keep the first two lines: a wrong path is a result the model can read."
</script>
<div data-hint>Lines count from 1. With offset 4 and limit 6 you want 4, 5, 6, 7, 8 and 9: <code>offset &lt;= n &lt; offset + limit</code>.</div>
<div data-hint>The last line shown is <code>offset + limit - 1</code>. What is left is the length of the file minus that.</div>
</py-cell>

### Step 4: the loop, then the count

`stand_in(question, history)` returns the next request as `(tool, arguments)`, or `None` when it is ready to answer. Its rules: search for a name from the question if there is one, else for our guessed word. Then read 14 lines around the best hit. For a question that wants a complete list, stop after the grep.

The other side is an index of the same files: 27 pieces of up to 12 lines, ranked by [BM25](#/l/9-rag/keyword-search-bm25), best 3 pieces. Its tokenizer keeps `extend_code` whole and also splits it into parts. It gets the same guessed word, so neither side knows more than the other.

<py-cell id="s4-loop" title="Step 4 · the loop against the index" uses="bm25,small_repo" needs="s2-limit,s3-read">
<script type="text/x-python" data-part="starter">
import json

def investigate(question, tools, max_calls=8):
    history, conversation, sent = [], question["text"], 0
    while True:
        sent += tokens(____)                          # what this call to the model sends
        request = stand_in(question, history) if len(history) < max_calls else None
        if request is None:
            break
        name, arguments = request
        result = ____                                 # run the tool the stand-in asked for
        history.append((name, arguments, result))
        conversation += "\n" + json.dumps({name: arguments}) + "\n" + result
    seen = "\n".join(result for _, _, result in history)
    return {"found": has_facts(question, seen), "calls": len(history), "sent": sent, "seen": seen,
            "returned": sum(tokens(r) for _, _, r in history)}

tools = {"grep": grep, "read": read}
chunks = make_chunks()
index = build_index(chunks, code_words)

for label, run in [("grep and read", lambda q: investigate(q, tools)),
                   ("index, best 3", lambda q: index_search(q, chunks, index, search))]:
    rows, totals = board(run)
    print(label, "  answer in view:", "  ".join(f"{kind} {a} of {b}" for kind, (a, b) in rows.items()))
    print("   ", totals)
</script>
<script type="text/x-python" data-part="solution">
import json

def investigate(question, tools, max_calls=8):
    history, conversation, sent = [], question["text"], 0
    while True:
        sent += tokens(conversation)                  # what this call to the model sends
        request = stand_in(question, history) if len(history) < max_calls else None
        if request is None:
            break
        name, arguments = request
        result = tools[name](**arguments)             # run the tool the stand-in asked for
        history.append((name, arguments, result))
        conversation += "\n" + json.dumps({name: arguments}) + "\n" + result
    seen = "\n".join(result for _, _, result in history)
    return {"found": has_facts(question, seen), "calls": len(history), "sent": sent, "seen": seen,
            "returned": sum(tokens(r) for _, _, r in history)}

tools = {"grep": grep, "read": read}
chunks = make_chunks()
index = build_index(chunks, code_words)

for label, run in [("grep and read", lambda q: investigate(q, tools)),
                   ("index, best 3", lambda q: index_search(q, chunks, index, search))]:
    rows, totals = board(run)
    print(label, "  answer in view:", "  ".join(f"{kind} {a} of {b}" for kind, (a, b) in rows.items()))
    print("   ", totals)
</script>
<script type="text/x-python" data-part="check">
_one = investigate(QUESTIONS[2], tools)
assert _one["found"], "The answer to the question about MAX_OPEN_SECONDS should be in view. Did you call the tool with its arguments? tools[name](**arguments)"
assert _one["calls"] == 2, f"That question takes a grep and a read. Yours made {_one['calls']} calls."
assert _one["sent"] != 24, "You counted the question three times and nothing else. Each call sends the whole conversation: tokens(conversation)."
assert _one["sent"] == 286, f"Over its three calls the model reads 8 + 86 + 192 = 286 tokens. Yours says {_one['sent']}. Count tokens(conversation), which holds the question, every request and every result so far."
_rows, _t = board(lambda q: investigate(q, tools))
assert _rows["all"] == [11, 12] and _t["calls"] == 20, f"grep and read should bring 11 of 12 answers into view with 20 tool calls. Yours: {_rows['all']} with {_t['calls']}."
</script>
<div data-hint>Each call sends everything so far. That text is in <code>conversation</code>.</div>
<div data-hint><code>tools</code> maps a name to a function, and <code>arguments</code> is a dictionary: <code>tools[name](**arguments)</code>.</div>
</py-cell>

| Twelve questions | grep and read | Index, best 3 |
|---|---|---|
| A name from the code (4) | 4 | 4 |
| Other words than the code (4) | 4 | 4 |
| Every place that … (4) | 3 | 1 |
| Tokens returned | 2,003 | 2,719 |
| Tokens the model reads, all calls | 3,239 | 2,831 |
| Calls to the model | 32 | 12 |

Read it carefully, because it is 12 questions over 20 small files. For finding one place, there is no difference. For a complete list, the index has no way to say "there are more", and best 3 is often not all. grep returns less text and needs more rounds, so the model reads somewhat more in total and you wait for 32 replies instead of 12.

And the guess did real work. Without it, using only the words of the question, grep brings 0 of the 4 "other words" answers into view, and the index 1. **The word `refund` came from outside both searches.**

## Break it

<break-it id="b1">

**Experiment 1: the file changes after the index was built.** Someone raises `MAX_OPEN_SECONDS` from 60 to 90. The index is not rebuilt. You ask both sides what it is set to.

<predict-q id="b1-p" kind="choice">

What does the index search return?

- An error, because the file no longer matches
- Nothing for this question
- <span data-correct>`MAX_OPEN_SECONDS = 60`, looking like any other result</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a stale index" uses="bm25,small_repo">
<script type="text/x-python" data-part="starter">
chunks = make_chunks()
index = build_index(chunks, code_words)

path = "src/doors/sensor.py"
FILES[path] = FILES[path].replace("MAX_OPEN_SECONDS = 60", "MAX_OPEN_SECONDS = 90")

question = QUESTIONS[2]
print(question["text"])
for label, result in [("index", index_search(question, chunks, index, search)), ("grep ", investigate(question))]:
    print(label, "says", sorted(set(re.findall(r"MAX_OPEN_SECONDS = \d+", result["seen"]))))
</script>
</py-cell>

<div slot="why">

The index says 60 and grep says 90. The index did nothing wrong. It holds a copy, and a copy is right about the moment it was made. Nothing in its result says when that was.

For a handbook that changes once a month this hardly matters. A coding agent edits files all day and searches them a minute later. It is the caching problem you know, with the difference that a wrong answer here reads like a right one. Real indexes answer with a layer of recent changes on top, which "Go deeper" comes to.

This is the reason Anthropic gives for search tools: they let Claude Code fetch files when it needs them, "effectively bypassing the issues of stale indexing". Still, grep is only as fresh as the files on the disk. It cannot see an unsaved editor window, or a colleague's branch.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a limit that keeps quiet.** You ask "Which files call `audit()`?" Six files do. The tool returns the first 5 matching lines and says nothing about the rest. Files are searched in order of path. The first is `src/codes/pickup.py` with 3 matching lines, the second is `src/codes/sms.py` with 2.

<predict-q id="b2-p" kind="number" answer="2">

How many of the six files does the model get to see?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · quiet, loud, and paths only" uses="small_repo">
<script type="text/x-python" data-part="starter">
def quiet(pattern, limit):
    return "\n".join(line for line in grep(pattern, limit=limit).splitlines() if not line.startswith("[cut"))

print("QUIET, 5 lines")
print(quiet("audit", 5))
print("\nLOUD, 5 lines")
print(grep("audit", limit=5))
print("\nPATHS ONLY")
print(grep("audit", mode="files"))
</script>
</py-cell>

<div slot="why">

**2.** The quiet result looks complete. A model that reads it has every reason to answer "two files", and a person who asked before a big change would believe it. We did not send it to a model, so this page does not say what one would answer.

The loud version costs one more line, about a dozen tokens, and changes what the reader knows: 5 of 17. Paths only is better still for this question. It lists seven files, because `src/common/audit.py` holds the word too: it defines the function. Finding the callers among the matches is the model's job.

Take the rule to every tool you build: **when you cut, say how much.** The [lesson on tool outputs](#/l/10-agents/tool-design-inputs-and-errors) has more on this.

</div>
</break-it>

## In real models

What we expect to last:

- **Search tools for agents come in a ladder**: names, then lines, then a part of a file. Each step costs more and is taken only where the last one pointed.
- **The model supplies the vocabulary and grep supplies exactness.** Clear names in your code help both.
- **No index means nothing to build and nothing to go stale.** The price is more rounds.
- **A complete list and a best-k list are different products.** Ask which one the question needs.

<right-now checked="2026-12-26">

**What three coding agents say they do.** <claim-tag kind="documented"></claim-tag>

| | What their own pages say, read on 26 December 2026 |
|---|---|
| **Claude Code** | Search by pattern and by regular expression. The docs we read name no built-in index of your code. The Grep tool "is built on ripgrep", has the modes `files_with_matches` (the default), `content` and `count`, and skips files named in `.gitignore`. On macOS, Linux and WSL the Grep and Glob tools are now absent by default: "Claude searches with `find` and `grep` through the Bash tool instead" |
| **Codex** | In its public source, the instructions sent with nearly every model listed say: "When you search for text or files, you reach first for `rg` or `rg --files`" |
| **Cursor** | Both. "Our agent makes heavy use of grep as well as semantic search, and the combination of these two leads to the best outcomes." Its site now says "Cursor is now Grok Build" |

Claude Code also has an LSP tool, which asks a language server for definitions and references. It is inactive until you install a plugin for your language.

**Does adding an index help?** Cursor compared its agent with and without semantic search. On its own test set, answers were 12.5% more accurate on average, between 6.5% and 23.5% depending on the model. In a live test, 0.3% more of the agent's code was kept, and 2.6% more in projects of 1,000 files or more. These are a vendor's own numbers about its own product, from November 2025.

Anthropic's advice from September 2025 goes the other way round. Semantic search is "usually faster than agentic search, but less accurate, more difficult to maintain, and less transparent", and it suggests starting with agentic search, meaning tools like the ones above.

Sources: [Claude Code: tools reference](https://code.claude.com/docs/en/tools-reference) · [Codex source, models.json](https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/models-manager/models.json) · [Cursor: semantic search](https://cursor.com/blog/semsearch) · [Anthropic: Claude Agent SDK](https://claude.com/blog/building-agents-with-the-claude-agent-sdk)

</right-now>

The two companies do not contradict each other as much as it seems. One says what to start with. The other says what a large codebase gains from adding a second kind of search. Our 12 questions agree with neither and disprove neither: they are too few, and their model is a script.

### Would you remove the index?

Cursor had both tools and a way to test on live users. Decide what you would measure before you open the card.

<wild-card id="cursor-semantic-search-ab" ask></wild-card>

**What to do with this as an engineer**

1. Before you build an index over files that sit on a disk, try grep and read for a day.
2. Give every search tool a limit, and make the limit speak.
3. Offer a cheap mode (paths, counts) next to the full one.
4. Write down 20 questions your team really asks, with the file that answers each. Run them before and after you add an index.
5. Keep generated files out of the search. A copy of old code is a wrong answer that matches perfectly.

## Go deeper

### What a glob means

A [[glob]] is a pattern for file names. It looks like a regular expression and is not one. `*` stops at a folder border. `**/` stands for any number of folders, none included, so `**/*.md` also finds the README. Braces mean a choice: `{docs,config}` is either of the two.

<py-cell id="d0-glob" title="Five globs" uses="small_repo">
<script type="text/x-python" data-part="starter">
for pattern in ["*.md", "**/*.md", "src/*.py", "{docs,config}/*", "build/**"]:
    print(f"{pattern:18}", glob_files(pattern).split("\n"))

print("grep may look in build:", visible("build/**"))
</script>
</py-cell>

`*.md` finds the README and misses the two files in `docs`. `src/*.py` finds nothing, because every Python file is one folder further down. A model that gets `No file fits src/*.py` may conclude that there is no Python, so this empty result is worth a hint in a real tool.

Look at the last two lines. The file `build/bundle.py` exists, and grep will not show it. That is usual: ripgrep's guide calls what it does not search its "most important feature" after recursive search, and `.gitignore` is the first rule on the list. Claude Code's docs point out that its Glob tool does list ignored files and its Grep tool does not. Here the ignored file says `MAX_OPEN_SECONDS = 90` and `RESEND_AFTER = 30`, both out of date. Hiding it is right, until someone asks why the shipped bundle misbehaves. Then the tool needs a way in: for Claude Code's Grep, "Claude passes its path directly".

### The pattern is code written by a model

A regular expression treats `(`, `.`, `[` and `{` as commands, so `refund(`, a natural search, is not a valid pattern.

<py-cell id="d0-escape" title="Three ways to look for a call" uses="small_repo">
<script type="text/x-python" data-part="starter">
for pattern in ["refund(", r"refund\(", r"\brefund\("]:
    print(pattern)
    print("  ", grep(pattern).replace("\n", "\n   "))
</script>
</py-cell>

The error is a result, and it says what to try. Claude Code's docs describe the same design: a pattern that ripgrep rejects "returns an error that includes ripgrep's diagnostic, so Claude can correct the input and search again". Patterns that are valid and mean something else are worse, because no error appears. `price.count` also matches `price_count`, since the dot fits any character.

Two smaller traps. `refund` without `\b`, the mark for a word border, also finds `refunds`. And a pattern is tested line by line, so a call that is split over two lines is not found by a pattern that spans both.

### Show the lines before

One question failed on the grep side: "Which tests use check_door?" The hits were lines of `tests/test_doors.py`, and the name of the test is three lines higher. grep has an option for this, `-B`, for lines before a match.

<py-cell id="d1-before" title="Context before a match" uses="small_repo">
<script type="text/x-python" data-part="starter">
def grep_before(pattern, glob="**/*", before=0):
    """Matches look like path:7:line. Lines shown only as context look like path-5-line, as in grep."""
    out = []
    for path in visible(glob):
        lines = FILES[path].splitlines()
        last = 0                                       # the last line number already shown
        for number, line in enumerate(lines, 1):
            if re.search(pattern, line):
                first = max(last + 1, number - before) # `before` lines up, but never before 1 or a line already shown
                for n in range(first, number):
                    out.append(f"{path}-{n}-{lines[n - 1]}")
                out.append(f"{path}:{number}:{line}")
                last = number
    return "\n".join(out) or f"No matches for {pattern}"

print(grep_before("check_door", glob="tests/**", before=3))
</script>
</py-cell>

Context is a trade. Three lines before each of the 17 hits for `audit` would fill a page. So the tool should offer context for a few hits and paths for many, and its [description](#/l/10-agents/tool-design-names-and-descriptions) should say so.

### An index for grep itself

At 19 files nobody notices that grep opens every one. Cursor writes of large repositories: "We routinely see rg invocations that take more than 15 seconds." `rg` is ripgrep, a fast grep.

An exact search can be made faster and stay exact. Cut every file into overlapping pieces of three characters, called [[trigrams|trigram]]: `refund` gives `ref`, `efu`, `fun`, `und`. Store which files hold which piece. A file that holds `refund` must hold all four. So look the four up, take the files that are in every list, and run the real grep on those files only.

The index is allowed to say yes too often. It is never allowed to say no wrongly. A file with `abc` in one place and `bcd` in another passes the test for `abcd` and does not hold it, which is why the last step stays.

<py-cell id="d2-trigrams" title="Exercise · which files are worth opening" uses="small_repo">
<script type="text/x-python" data-part="starter">
def trigrams(text):
    return {text[i:i + 3] for i in range(len(text) - 2)}

def build_trigram_index(files):
    index = {}
    for path, text in files.items():
        for gram in trigrams(text):
            index.setdefault(gram, set()).add(path)
    return index

def candidates(literal, index, files):
    grams = trigrams(literal)
    if ____:                                           # too short: the index cannot rule anything out
        return set(files)
    lists = [index.get(gram, set()) for gram in grams]
    return ____                                        # the files that are in EVERY list

files = {path: FILES[path] for path in visible()}
index = build_trigram_index(files)
print(len(index), "trigrams from", len(files), "files")
for literal in ["extend_code", "refund", "E41", "def ", "or"]:
    maybe = candidates(literal, index, files)
    real = [p for p in maybe if literal in files[p]]
    print(f"{literal!r:14} open {len(maybe):2} of {len(files)} files, {len(real)} hold it")
</script>
<script type="text/x-python" data-part="solution">
def trigrams(text):
    return {text[i:i + 3] for i in range(len(text) - 2)}

def build_trigram_index(files):
    index = {}
    for path, text in files.items():
        for gram in trigrams(text):
            index.setdefault(gram, set()).add(path)
    return index

def candidates(literal, index, files):
    grams = trigrams(literal)
    if not grams:                                      # too short: the index cannot rule anything out
        return set(files)
    lists = [index.get(gram, set()) for gram in grams]
    return set.intersection(*lists)                    # the files that are in EVERY list

files = {path: FILES[path] for path in visible()}
index = build_trigram_index(files)
print(len(index), "trigrams from", len(files), "files")
for literal in ["extend_code", "refund", "E41", "def ", "or"]:
    maybe = candidates(literal, index, files)
    real = [p for p in maybe if literal in files[p]]
    print(f"{literal!r:14} open {len(maybe):2} of {len(files)} files, {len(real)} hold it")
</script>
<script type="text/x-python" data-part="check">
_f = {"a": "abc then bcd", "b": "abcd", "c": "xyz"}
_i = build_trigram_index(_f)
_c = candidates("abcd", _i, _f)
assert _c == {"a", "b"}, f"Files a and b both hold abc and bcd. Yours: {_c}. Use set.intersection(*lists)."
assert candidates("abcz", _i, _f) == set(), "The piece bcz is in no file, so no file can hold abcz. Use the intersection, not a union."
assert candidates("ab", _i, _f) == {"a", "b", "c"}, "A text of two letters has no trigram. So every file has to be opened: if not grams: return set(files)."
for _w in ("extend_code", "audit(", "MAX_OPEN", "raise "):
    assert {p for p in files if _w in files[p]} <= candidates(_w, index, files), f"The index dropped a file that holds {_w!r}. That must never happen."
</script>
</py-cell>

`extend_code` opens 2 files of 19. `def ` opens 13, because it is everywhere. `or` opens all of them. So the gain depends on the pattern, and a pattern such as `.*` gains nothing.

With this index you are back in the business of freshness, and the rule changes. If a file was edited after the build, the index may lack its new pieces and say no wrongly, which breaks the one promise it had. Cursor's post says such an index "also needs to be very fresh". They build it on a Git commit and store later changes as a layer on top. In your version that would be: always add the files changed since the build to the candidates.

### What each side costs

The table in "The idea" left out the running costs. An index reads everything once (with [embeddings](#/l/9-rag/semantic-search), one model run per piece) and updates the pieces of each changed file. grep pays at question time: every file is opened, and the model takes several rounds, each sending the conversation again, where an index takes one.

Two ways to shrink what grep makes the model read: fewer rounds, by asking for several searches in one reply, and [prompt caching](#/l/8-building/prompt-and-semantic-caching), which makes the repeated part cheaper.

What about raising k? With the best 10 pieces the index brings all 12 answers into view, one more than grep, and returns 6,282 tokens, three times as many. Here that is 10 of all 27 pieces. In 20,000 files, 10 pieces are almost nothing, and "every caller" is out of reach again.

One cost is easy to forget. An index is a second copy, and whoever may ask it may read what is in it, so it needs [access control](#/l/9-rag/access-control) of its own. With grep, the check is on the file tool: a path from a model is input from outside. In memory a wrong path is a missing key. On a disk, `../../` is a way out of the project, and a [permission check](#/l/10-agents/permissions) has to resolve the path first.

### When grep is the wrong tool

- **The text is prose and the asker does not know its words.** Our handbook questions such as "The doors are frozen shut" are this case. [Semantic search](#/l/9-rag/semantic-search) and [hybrid search](#/l/9-rag/hybrid-search) exist for it.
- **The files are not text.** A PDF or a scan holds no lines until something extracts them.
- **You need a ranking.** 400 matches in order of path are a list, not an answer.
- **The question is about structure.** "Who calls this method, through this interface?" is a question for a language server, which knows types. grep finds the characters, in comments and strings too.
- **The data sits behind a network.** One request per file and per question is slow. There, a search service that keeps an index wins.

One study compared the two on something other than code. Sen and co-authors (2026) ran grep and vector search on 116 questions from LongMemEval, a test set of long conversation histories, inside four agent programs, Claude Code and Codex among them. In their first experiment "grep generally yields higher accuracy than vector retrieval", while scores "still depend strongly on which harness and tool-calling style is used". <claim-tag kind="documented"></claim-tag> We read the abstract only, and it is one data set.

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| The agent says a function does not exist | The first pattern was too narrow and it stopped | Read the trace. One empty grep is not proof |
| It edits a generated file | Ignored folders are not ignored by this tool | Run the tool's own search for a name in `build/` |
| It finds "all" uses and misses some | A quiet limit, or a call split over two lines | Compare with `mode="files"` and a shorter pattern |
| The window fills after one search | A minified file with one line of 200 KB | Cut long lines too, not only the number of lines |
| Results differ on two machines | Another `.gitignore`, another grep, another branch | Print the list of files searched |
| Every question costs five rounds | The names in the code say little | Look at which words fail. Rename, or add a short map file |

The last fix is the cheapest index there is. A README that says "`src/payments` moves money" gives the model the right word before it guesses.

### Interview questions

**When would you add semantic search next to grep?**
When my own questions show misses that no guessed word fixes, or when the codebase is large and unfamiliar in its naming. Then I would offer both and compare the same questions before and after.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="names, lines, part of a file">

Name the three search tools from cheapest to most expensive, and what each returns.

<div slot="answer">

glob returns file names. grep returns the matching lines with path and line number. read returns part of one file with line numbers. Each result decides the next request.

</div>
</recall-q>
<recall-q id="r2">

A question says "money back" and the code says `refund`. Who closes that gap when the search is grep, and what happened in this lesson without it?

<div slot="answer">

The model, by trying a likely word. grep only compares characters. Using just the words of the question, grep brought 0 of the 4 answers of this kind into view. With the guessed word, both grep and the index brought all 4.

</div>
</recall-q>
<recall-q id="r3">

Why must a search tool say when it cuts its result?

<div slot="answer">

A cut list looks like a complete one. With a quiet limit of 5 lines, 2 of the 6 files that call `audit` were visible and nothing hinted at the other 4. One line such as "5 of 17 shown" lets the model narrow the search or ask for paths only.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="claude-code-tools-reference,anthropic-effective-context-engineering,anthropic-agent-sdk-post,cursor-semantic-search-post,cursor-fast-regex-search,sen-is-grep-all-you-need,ripgrep-guide,openai-codex-repo"></res-list>
