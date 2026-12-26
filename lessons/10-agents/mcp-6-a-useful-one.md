---
id: 10-agents/mcp-6-a-useful-one
title: MCP 6: a useful server
build: A server over 27 company notes that a model can use well. Short search hits, a page cursor that needs no memory on the server, errors that name the next step, and a limit at the door. Then the count: 7 calls against 34 for the same four questions.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["tool-calling-basics", "agent-loop", "context-window"]
widget: mcp-6-a-useful-one
sources:
  - Anthropic, Writing effective tools for AI agents, with agents | https://www.anthropic.com/engineering/writing-tools-for-agents | 2025-09-11
  - MCP specification 2026-07-28, pagination | https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/pagination | 2026-07-28
  - MCP specification 2026-07-28, tools | https://modelcontextprotocol.io/specification/2026-07-28/server/tools | 2026-07-28
  - MCP Python SDK, Pagination | https://py.sdk.modelcontextprotocol.io/advanced/pagination/ | opened 2026-12-26
  - MCP Python SDK, Tools | https://py.sdk.modelcontextprotocol.io/servers/tools/ | opened 2026-12-26
  - MCP Python SDK, Structured Output | https://py.sdk.modelcontextprotocol.io/servers/structured-output/ | opened 2026-12-26
  - MCP Python SDK, Handling errors | https://py.sdk.modelcontextprotocol.io/servers/handling-errors/ | opened 2026-12-26
  - Claude Code docs, MCP | https://code.claude.com/docs/en/mcp | opened 2026-12-26
---

[MCP 3](#/l/10-agents/mcp-3-a-real-server) gave you a server that works. This one is about a server that helps. The easy way is to wrap each operation of your storage in a tool. It passes every test, and a model that uses it reads thousands of words to find one sentence. You will build the other kind and count the difference.

### What runs on this page

- **The server is our hand-made MiniServer** from MCP 3, not the official SDK. The messages follow the specification. One block of SDK code further down is marked "not run".
- **The notes are made up.** 27 notes of an invented parcel locker company, 25 short and 2 long.
- **No model runs.** You play the model, and in step 4 we wrote the list of calls. A real model may choose other calls.
- **Token counts are an estimate**: characters divided by 4.

## Predict

The notes sit in a storage with two operations: list all notes, and get one note by its id. Your server offers exactly these two as tools. The list holds ids, titles and dates. There are 27 notes.

<predict-q id="p-calls" kind="number" answer="28" accept="28">

A user asks "Which notes mention the depot?" How many tool calls does a careful model need?

<div slot="reveal">

**28.** One for the list, and one for each note, because a title does not say what the text mentions. That is 4,675 tokens of results. The server that you build here needs 3 calls and 536 tokens.

</div>
</predict-q>

## Play

You are the model. Answer the question at the top, and watch the count.

1. **Useful server.** Search for `depot`, then press **Next page** until it is gone. How many notes?
2. Search for `depot` again. Now change the query to `refund`, leave the cursor in its field, and call again.
3. **Thin server.** Try "By what time must I report that I am ill?" Which note do you open, and what does it cost?
4. **Useful server**, `read_note` with the note `leave_policy`. Then repair the name.

<notes-server id="desk"></notes-server>

The player opens the server and shows your last call from the inside.

<flow-player flow="inside-the-server" input-from="#desk" title="One call, inside the server"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 236" role="img" aria-label="Thin server: list, get, get, get, and the model does the searching. Useful server: search, then read one section. The work moved into the server.">
  <text x="14" y="30" font-size="20">thin</text>
  <text x="14" y="60" font-size="17">list, get, get, get …</text>
  <text x="14" y="84" font-size="16" class="soft">the MODEL does the searching</text>
  <path class="ink no" d="M10 90 L200 86"/>
  <text x="14" y="134" font-size="20">useful</text>
  <text x="14" y="164" font-size="17">search, read one part</text>
  <path class="ink hl" d="M12 172 Q90 179 178 171"/>
  <text x="14" y="198" font-size="16">the SERVER does the searching</text>
  <text x="14" y="224" font-size="15" class="soft">code is cheap, reading is not</text>
</svg>
</figure>

A normal client of an API is a program. It can fetch 27 notes, loop over them and throw 26 away, and nobody pays for it. A model has no such loop. Everything your tool returns goes into its [[context window|context-window]], and every later request sends it again.

Anthropic names the mistake: "A common error we've observed is tools that merely wrap existing software functionality or API endpoints". Their example is an address book. Offer `search_contacts`, not `list_contacts`.

So a useful server moves work from the model into code. Four rules, one for each step below:

| Rule | Here |
|---|---|
| Return what the next decision needs | A hit has the id of the note, the section, the date and one short piece of text |
| Say how much is left, and how to get it | A total and a cursor |
| When a call fails, name the next call | "This note is long. Call read_note again with one of these sections: …" |
| Never trust yourself to stay small | Every result is weighed at the door |

A [[cursor|pagination-cursor]] is a marker for where you stopped reading. The caller sends it back to get the next page.

<predict-q id="p-state" kind="choice">

Between page 1 and page 2, your server is restarted. Where should the position in the list be stored, so that page 2 still works?

- In a variable of the server, under the name of the client
- <span data-correct>In the cursor itself, which the client sends back</span>
- In the model's memory: it can count to 3

<div slot="reveal">

**In the cursor.** The protocol has no session: the specification says that "a server cannot rely on implicit per-connection state to relate one tool call to the next". A variable is lost at a restart, and with two copies of the server the second one never had it.

</div>
</predict-q>

You know this from web APIs with a `next` link. The comparison stops at who follows it. A program follows every link. A model decides whether page 2 is worth it, so it needs the total to decide well.

## Code along

Four steps. Replace each `____` and press **Run**. [Tools 2](#/l/10-agents/tool-design-inputs-and-errors) did paging and error texts for one table of orders. Here the data is text, some of it long, and the tools have to lead to each other.

Already loaded: `NOTES`, a dictionary from note id to `{"title", "updated", "parts"}`, where `parts` maps a heading to its text. `find(query)` returns the matching sections as `(note, heading)`, best first. It matches words, nothing cleverer.

### Step 1: a hit that leads somewhere

A hit has two jobs. It may already hold the answer. And if it does not, it must hold what the next call needs.

`sentences(text)` cuts a text into sentences. `best_sentence(parts, query)` gives the number of the one that fits best.

<py-cell id="s1-hit" title="Step 1 · one hit" uses="mcp_messages,mcp_kit,handbook,handbook_long,notes_desk">
<script type="text/x-python" data-part="starter">
def snippet(text, query, width=WIDTH):               # WIDTH is 240 characters
    parts = sentences(text)
    start = best_sentence(parts, query)
    rest = "".join(____).strip()                     # from the best sentence to the end
    before = "…" if ____ else ""                     # did we leave something out in front?
    after = "…" if ____ else ""                      # and behind?
    return before + rest[:width].rstrip() + after

def hit(note, heading, query):
    return {"note": note, "section": heading, "updated": NOTES[note]["updated"],
            "text": ____}

for note, heading in find("report ill")[:3]:
    print(hit(note, heading, "report ill"), "\n")
</script>
<script type="text/x-python" data-part="solution">
def snippet(text, query, width=WIDTH):               # WIDTH is 240 characters
    parts = sentences(text)
    start = best_sentence(parts, query)
    rest = "".join(parts[start:]).strip()            # from the best sentence to the end
    before = "…" if start > 0 else ""                # did we leave something out in front?
    after = "…" if len(rest) > width else ""         # and behind?
    return before + rest[:width].rstrip() + after

def hit(note, heading, query):
    return {"note": note, "section": heading, "updated": NOTES[note]["updated"],
            "text": snippet(NOTES[note]["parts"][heading], query)}

for note, heading in find("report ill")[:3]:
    print(hit(note, heading, "report ill"), "\n")
</script>
<script type="text/x-python" data-part="check">
_t = "Alpha comes first. Then the depot opens. It closes at six."
assert snippet(_t, "depot") == "…Then the depot opens. It closes at six.", f"For the query depot, the text should begin at the sentence with the depot and say with … that something came before. Yours: {snippet(_t, 'depot')!r}."
assert snippet(_t, "alpha") == _t, f"The best sentence is the first one and the whole text fits, so no … is needed. Yours: {snippet(_t, 'alpha')!r}."
_c = snippet(_t, "depot", 8)
assert _c == "…Then the…", f"With a width of 8 the text is cut, and the reader must see that: '…Then the…'. Yours: {_c!r}. Compare the length of rest with width."
_h = hit("leave-policy", "Sick leave", "report ill")
assert isinstance(_h["text"], str) and len(_h["text"]) <= WIDTH + 2, f"The text of a hit should be the snippet of one section, at most {WIDTH} characters and two marks. Yours has {len(_h['text'])}."
assert _h["text"].startswith("…If you are ill"), f"The snippet should come from the section's own text, NOTES[note]['parts'][heading], and use the query. Yours: {_h['text'][:60]!r}."
</script>
<div data-hint><code>parts[start:]</code> is the list from the best sentence to the end. Something was left out in front when <code>start</code> is not 0.</div>
<div data-hint>The text of one section is <code>NOTES[note]["parts"][heading]</code>. Give it to <code>snippet</code>, together with the query.</div>
</py-cell>

The first hit is the right section, and its piece of text does **not** hold the answer: it begins two sentences too late. That will happen. The hit names `leave-policy` and `Sick leave`, so the model can read the section in one call.

Look at `updated` too. This handbook has two notes on being on call, one of them old. The date lets the model choose.

### Step 2: a cursor that carries its own memory

The cursor holds two things: the position, and a mark of the query it was made for. `mark(query)` is a short checksum of the query's words. `seal(text)` packs the text so that nobody is tempted to edit it, and `unseal(cursor)` unpacks it or raises `ValueError`. `PAGE` is 3.

<py-cell id="s2-page" title="Step 2 · one page and a way on" uses="mcp_messages,mcp_kit,handbook,handbook_long,notes_desk" needs="s1-hit">
<script type="text/x-python" data-part="starter">
def search_page(query, cursor=""):
    found, start = find(query), 0
    if cursor:
        try:
            position, made_for = unseal(cursor).split(":")
            start = int(position)
        except ValueError:
            raise ToolError("This cursor is not one of ours. Leave cursor out to start at page 1.")
        if ____:                                          # the cursor was made for other words
            raise ToolError("This cursor belongs to another query. Repeat that query, or leave cursor out to start this one at page 1.")
    page = {"total": ____,
            "hits": [hit(note, heading, query) for note, heading in found[____]]}
    if ____:                                              # something is left after this page
        page["next_cursor"] = seal(f"{start + PAGE}:{mark(query)}")
    return page

page = search_page("depot")
print(page["total"], [h["note"] for h in page["hits"]], page.get("next_cursor"))
while "next_cursor" in page:
    page = search_page("depot", page["next_cursor"])
    print(page["total"], [h["note"] for h in page["hits"]], page.get("next_cursor"))
</script>
<script type="text/x-python" data-part="solution">
def search_page(query, cursor=""):
    found, start = find(query), 0
    if cursor:
        try:
            position, made_for = unseal(cursor).split(":")
            start = int(position)
        except ValueError:
            raise ToolError("This cursor is not one of ours. Leave cursor out to start at page 1.")
        if made_for != mark(query):                       # the cursor was made for other words
            raise ToolError("This cursor belongs to another query. Repeat that query, or leave cursor out to start this one at page 1.")
    page = {"total": len(found),
            "hits": [hit(note, heading, query) for note, heading in found[start:start + PAGE]]}
    if start + PAGE < len(found):                         # something is left after this page
        page["next_cursor"] = seal(f"{start + PAGE}:{mark(query)}")
    return page

page = search_page("depot")
print(page["total"], [h["note"] for h in page["hits"]], page.get("next_cursor"))
while "next_cursor" in page:
    page = search_page("depot", page["next_cursor"])
    print(page["total"], [h["note"] for h in page["hits"]], page.get("next_cursor"))
</script>
<script type="text/x-python" data-part="check">
def _ids(p): return [(h["note"], h["section"]) for h in p["hits"]]
_all, _p = find("depot"), search_page("depot")
assert _p["total"] == 8, f"total is the number of ALL matches, 8 for depot, so that the model knows what it has not seen. Yours is {_p['total']}."
assert _ids(_p) == _all[:3], f"Page 1 should hold the first {PAGE} matches. Yours holds {len(_ids(_p))}. Slice from start to start + PAGE."
_seen, _n = _ids(_p), 1
while "next_cursor" in _p and _n < 9:
    _p, _n = search_page("depot", _p["next_cursor"]), _n + 1
    _seen += _ids(_p)
assert _n == 3 and _seen == _all, f"Following the cursors should give all 8 matches once, on 3 pages. Yours gave {len(_seen)} on {_n}."
_six = next(q for q in ("console", "parcel", "refund", "page", "code", "locker", "customer", "week", "manager", "team", "door", "key", "phone") if len(find(q)) % PAGE == 0)
_p = search_page(_six); _n = 1
while "next_cursor" in _p and _n < 30:
    _p, _n = search_page(_six, _p["next_cursor"]), _n + 1
assert _p["hits"], f"The query {_six!r} has {len(find(_six))} matches, which fill the last page exactly. Yours then offers one more page, and it is empty. Use < and not <=."
try:
    search_page("refund", seal(f"3:{mark('depot')}"))
except ToolError:
    pass
else:
    raise AssertionError("A cursor for depot was accepted with the query refund. Compare made_for with mark(query).")
assert search_page("the depots", seal(f"3:{mark('depot')}"))["hits"], "'depot' and 'the depots' have the same mark, because only the words that count are used. Compare made_for with mark(query), not with the text of the query."
</script>
<div data-hint><code>made_for</code> came out of the cursor. The mark of the query in this call is <code>mark(query)</code>. They must be equal.</div>
<div data-hint>The slice is <code>start:start + PAGE</code>. Something is left when <code>start + PAGE</code> is smaller than <code>len(found)</code>.</div>
</py-cell>

Three pages, eight sections from six notes, and the server remembered nothing between the calls. `mark` is a checksum against mistakes. It is not a lock: anyone can unpack a cursor and build another. Put no secret in it, and check on every page whether this caller may read these notes.

<figure class="hand-note">
<svg viewBox="0 0 470 168" role="img" aria-label="A cursor unpacked: 3, then a checksum of the word depot. The position says where to go on. The checksum says for which question. The server stores nothing.">
  <text x="14" y="34" font-size="20">MzpiYT… = "3 : mark(depot)"</text>
  <path class="ink" d="M168 44 L150 70 M151 58 L149 71 L161 67"/>
  <path class="ink" d="M236 44 L272 70 M259 68 L273 71 L268 58"/>
  <text x="70" y="94" font-size="18">where to go on</text>
  <text x="250" y="94" font-size="18">for which question</text>
  <path class="ink hl" d="M248 102 Q320 109 398 101"/>
  <text x="14" y="138" font-size="18">the server stores: nothing</text>
  <text x="14" y="160" font-size="15" class="soft">packed, not locked. anybody can open it</text>
</svg>
</figure>

### Step 3: a long note, and a wrong name

`read_note` has four outcomes. Two of them are errors, and both must tell the model what to send next. The long note without a section is **not** an error: the model could not know that the note is long.

`whole(note)` is the note as one text. `near(name, names)` compares spelling: it gives `" Did you mean leave-policy?"`, or nothing when no name is close. `LIMIT` is 1,600 characters.

<py-cell id="s3-read" title="Step 3 · four outcomes" uses="mcp_messages,mcp_kit,handbook,handbook_long,notes_desk">
<script type="text/x-python" data-part="starter">
def read_part(note, section=""):
    if note not in NOTES:
        raise ToolError(f"No note {note!r}.{____} search_notes finds notes by their words.")
    parts = NOTES[note]["parts"]
    if not section and ____:                              # small enough to send whole
        return whole(note)
    if not section:
        return "This note is long. Call read_note again with one of these sections: " + "; ".join(____)
    if section not in parts:
        raise ____
    return f"## {section}\n{parts[section]}"

for arguments in [("on-call",), ("leave-policy",), ("leave-policy", "Sick leave"), ("leave_policy",), ("leave-policy", "Illness")]:
    try:
        print(arguments, "->", read_part(*arguments)[:150], "\n")
    except ToolError as error:
        print(arguments, "-> ERROR:", error, "\n")
</script>
<script type="text/x-python" data-part="solution">
def read_part(note, section=""):
    if note not in NOTES:
        raise ToolError(f"No note {note!r}.{near(note, list(NOTES))} search_notes finds notes by their words.")
    parts = NOTES[note]["parts"]
    if not section and len(whole(note)) <= LIMIT:         # small enough to send whole
        return whole(note)
    if not section:
        return "This note is long. Call read_note again with one of these sections: " + "; ".join(parts)
    if section not in parts:
        raise ToolError(f"{note} has no section {section!r}. Sections: {'; '.join(parts)}")
    return f"## {section}\n{parts[section]}"

for arguments in [("on-call",), ("leave-policy",), ("leave-policy", "Sick leave"), ("leave_policy",), ("leave-policy", "Illness")]:
    try:
        print(arguments, "->", read_part(*arguments)[:150], "\n")
    except ToolError as error:
        print(arguments, "-> ERROR:", error, "\n")
</script>
<script type="text/x-python" data-part="check">
def _fails(*a):
    try:
        got = read_part(*a)
    except ToolError as e:
        return str(e)
    except KeyError as e:
        raise AssertionError(f"read_part{a} crashed with KeyError {e}. The model would read only that the tool failed. Raise ToolError with a sentence.")
    raise AssertionError(f"read_part{a} should fail, and it returned {got[:60]!r}. If you return an error text, the call counts as a success. Raise it.")
assert "leave-policy" in _fails("leave_policy"), "For leave_policy the error should offer the close name: near(note, list(NOTES))."
assert "search_notes" in _fails("holidays"), "When no name is close, the sentence about search_notes is all the model has. Keep it."
_o = read_part("leave-policy")
assert len(_o) <= LIMIT, f"leave-policy has {len(whole('leave-policy'))} characters, more than LIMIT, and yours sent {len(_o)}. Compare len(whole(note)) with LIMIT."
assert "Sick leave" in _o and "Unpaid leave" in _o, f"For a long note, send the names of all its sections. Yours: {_o[:120]!r}."
assert read_part("on-call") == whole("on-call"), "A short note should come back whole, without a second call."
assert "Sick leave" in _fails("leave-policy", "Illness"), "An unknown section should be answered with the sections that exist, so that the next call can be right."
assert "09:30" in read_part("leave-policy", "Sick leave"), "The section Sick leave should come back with its text."
</script>
<div data-hint>The first gap is a call: <code>near(note, list(NOTES))</code>. The size test is <code>len(whole(note)) &lt;= LIMIT</code>.</div>
<div data-hint><code>parts</code> is a dictionary, and joining it joins its keys, which are the headings. The last gap is a <code>ToolError(f"…")</code> that lists them.</div>
</py-cell>

Every dead end now has a door in it. The model needs no luck to go from a wrong name to the right section.

### Step 4: weigh every result, then count

Next month somebody pastes a log file into a note. So one check stands at the door of **every** tool.

`limited` takes a tool and returns the same tool with the check around it. The line `@functools.wraps(function)` copies the name, the docstring and the signature to the new function. Experiment 2 shows why it is there.

<py-cell id="s4-server" title="Step 4 · the door, and the bill" uses="mcp_messages,mcp_kit,handbook,handbook_long,notes_desk" needs="s1-hit,s2-page,s3-read">
<script type="text/x-python" data-part="starter">
import functools

def limited(function, limit=LIMIT):
    @functools.wraps(function)
    def guarded(**arguments):
        text = ____                                  # run the tool with its arguments
        if ____:
            raise ToolError(____)                    # how big, what is allowed, what to do
        return text
    return guarded

print(len(limited(search_notes)(query="depot")), "characters may leave")
server = MiniServer("Notes")
for function in (search_notes, read_note):           # they use your search_page and your read_part
    server.tool()(limited(function))

compare(server)
</script>
<script type="text/x-python" data-part="solution">
import functools

def limited(function, limit=LIMIT):
    @functools.wraps(function)
    def guarded(**arguments):
        text = function(**arguments)                 # run the tool with its arguments
        if len(text) > limit:
            raise ToolError(f"The result has {len(text)} characters and the limit is {limit}. Ask for less: one section, or a narrower query.")
        return text
    return guarded

print(len(limited(search_notes)(query="depot")), "characters may leave")
server = MiniServer("Notes")
for function in (search_notes, read_note):           # they use your search_page and your read_part
    server.tool()(limited(function))

compare(server)
</script>
<script type="text/x-python" data-part="check">
def _log(lines: int) -> str:
    """A tool with a result of any size."""
    return "0123456789" * lines
_g = limited(_log, 100)
assert _g(lines=10) == "0123456789" * 10, "A result of exactly the limit is allowed. Return the text as it is, and compare with >."
try:
    _r = _g(lines=11)
except ToolError as _e:
    assert "110" in str(_e) and "100" in str(_e), f"Say how big the result is and what is allowed: 110 and 100. Yours says {str(_e)!r}."
    assert len(str(_e)) > 40, f"Add what the model can do about it, for example ask for one section. Yours says only {str(_e)!r}."
else:
    raise AssertionError(f"110 characters passed a limit of 100, and came out as {len(_r)}. Raise a ToolError. Do not cut the text: half a JSON document cannot be read, and nobody is told.")
assert [t["name"] for t in MiniClient(server).ask("tools/list")["result"]["tools"]] == ["search_notes", "read_note"], "The server should list search_notes and read_note. Keep the line @functools.wraps(function)."
</script>
<div data-hint>The arguments arrive as a dictionary, so the call is <code>function(**arguments)</code>.</div>
<div data-hint><code>ToolError(f"The result has {len(text)} characters and the limit is {limit}. Ask for one section, or a narrower query.")</code></div>
</py-cell>

Read the table with care. The useful server's **definitions** cost more: 194 tokens against 72, on every request, because they explain more. So a long conversation that rarely uses these tools pays the extra each time and gets little back. The results cost far less: 1,336 tokens for the four questions against 9,072, and 7 calls against 34.

More than half of the difference comes from one question, because a thin server cannot say who mentions the depot without reading everything: 4,675 tokens against 536. The question about acknowledging a page (an alert to the person on duty) is closer, 193 against 645. If your users ask only for short notes they can name, a thin server is not so bad.

## Break it

<break-it id="b1">

**Experiment 1: a cursor that holds only a number.** A colleague simplifies the cursor to `3`. In this conversation the model searches for `depot`, reads page 1, then changes its mind and searches for `refund`. It leaves the old cursor in the call.

<predict-q id="b1-p" kind="choice">

Three sections mention a refund. What does the server answer?

- An error, because the cursor is from another search
- The three sections
- <span data-correct>No hits, and no error</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the old cursor with a new query" uses="mcp_messages,mcp_kit,handbook,handbook_long,notes_desk">
<script type="text/x-python" data-part="starter">
def simple_page(query, cursor=""):
    found, start = find(query), int(cursor or 0)
    page = {"total": len(found), "hits": [note for note, _ in found[start:start + PAGE]]}
    if start + PAGE < len(found):
        page["next_cursor"] = str(start + PAGE)
    return page

old = simple_page("depot")["next_cursor"]
print("number only:  ", simple_page("refund", old))

old = search_page("depot")["next_cursor"]
try:
    print("with the mark:", search_page("refund", old))
except ToolError as error:
    print("with the mark:", error)
</script>
</py-cell>

<div slot="why">

**An empty page that looks like an honest answer.** The server skipped the first three matches, and there are only three. `total` says 3 and `hits` is empty, which a careful reader may notice. With a longer list, the model would simply miss the three best hits, and nothing would look wrong.

The mark turns a wrong answer into an error with a way out. Put into a cursor everything that must be the same on the next page: the query, the filters, the sort order.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a wrapper without `functools.wraps`.** Somebody deletes the line, because "it does nothing". The server registers both tools and starts without an error.

<predict-q id="b2-p" kind="number" answer="1" accept="1|one">

The client asks for `tools/list`. How many tools are in the answer?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · what the client sees" uses="mcp_messages,mcp_kit,handbook,handbook_long,notes_desk">
<script type="text/x-python" data-part="starter">
def careless(function, limit=LIMIT):
    def guarded(**arguments: str) -> str:
        text = function(**arguments)
        if len(text) > limit:
            raise ToolError(f"The result has {len(text)} characters and the limit is {limit}.")
        return text
    return guarded

for wrapper in (limited, careless):
    mcp = MiniServer("Notes")
    for function in (search_notes, read_note):
        mcp.tool()(wrapper(function))
    client = MiniClient(mcp)
    print(wrapper.__name__)
    for tool in client.ask("tools/list")["result"]["tools"]:
        print("   ", tool["name"], "|", tool["description"][:40], "|", tool["inputSchema"]["required"])
    answer = client.ask("tools/call", {"name": "search_notes", "arguments": {"query": "depot"}})
    print("    a call to search_notes:", answer.get("error", {}).get("message", "works"))
</script>
</py-cell>

<div slot="why">

**One**, and it is useless. Its name is `guarded`, it has no description, and it wants an argument called `arguments`. Both tools had the same name, so MiniServer kept only the first. A call to `search_notes`, the old name, now gets `Unknown tool: search_notes`.

The server reads the tool from the function. A wrapper is another function, with its own name, docstring and signature, unless you copy them. Any wrapper can do this: a timer, a log, a permission check. A test that compares `tools/list` with a saved copy finds it in a second.

</div>
</break-it>

## In real models

What we expect to last:

- **Tools for tasks, not for endpoints.** Anthropic recommends "a few thoughtful tools targeting specific high-impact workflows".
- **Small results that say what is missing.** They suggest "some combination of pagination, range selection, filtering, and/or truncation with sensible default parameter values".
- **State travels in the arguments.** The specification calls such a value an explicit handle, and says that the model carries it forward.
- **The limit belongs in the server.** An app may have its own limit, and then the app decides what your user sees.

<right-now checked="2026-12-26">

**What one app does with a big result.** Claude Code, from its documentation on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| Result of an MCP tool | What happens |
|---|---|
| Over 10,000 tokens | A warning in the transcript view |
| Over 25,000 tokens, the default limit | Saved to a file. The conversation gets a message with the path |
| Text over 50,000 characters | Also saved to a file |
| Error text over about 11,000 characters | Only the first and the last 5,000 characters stay |

The user can change the token limit with `MAX_MCP_OUTPUT_TOKENS`, and a tool can declare its own. Other apps have other rules.

Source: [Claude Code, MCP output limits](https://code.claude.com/docs/en/mcp#mcp-output-limits-and-warnings)

</right-now>

**What to do with this as an engineer**

1. Write ten real questions before you write a tool. Count the calls and the tokens that each one needs.
2. Give every hit what the next call needs, and a date when notes can be old.
3. Put into the cursor everything the next page depends on. Refuse it when something does not fit.
4. Put one size check around all tools, and copy the signature when you wrap.

## Go deeper

### Two kinds of paging, and only one is the protocol's

MCP has paging of its own, and it is easy to mix up with yours.

| | The protocol's cursor | Your cursor |
|---|---|---|
| Where | `tools/list`, `resources/list`, `resources/templates/list`, `prompts/list` | An argument and a field of **your** tool |
| Who follows it | The client, in code. The model never sees it | The model, if it wants to |
| Names | `cursor` and `nextCursor` | You choose |
| A bad cursor | A protocol error, "SHOULD" be `-32602` | An error result that the model can read |

`tools/call` is not in the first list. So nobody pages the result of your tool for you.

If you write a client, you follow the first kind. The specification has a trap for you: "an empty string is a valid cursor and thus **MUST NOT** be treated as the end of results". The end is a **missing** `nextCursor`.

<py-cell id="d1-list" title="Exercise · read the whole tool list" uses="mcp_messages,mcp_kit,handbook,handbook_long,notes_desk">
<script type="text/x-python" data-part="starter">
def all_tools(ask, most=50):
    """ask(cursor) returns one page: {"tools": [...]} and maybe "nextCursor"."""
    tools, cursor = [], None
    for _ in range(most):
        page = ask(cursor)
        tools += page["tools"]
        if ____:                                     # this was the last page
            return tools
        cursor = ____
    raise RuntimeError(f"still not finished after {most} pages")

names = [tool["name"] for tool in all_tools(paged_tools())]
print(len(names), "tools, from", names[0], "to", names[-1])
</script>
<script type="text/x-python" data-part="solution">
def all_tools(ask, most=50):
    """ask(cursor) returns one page: {"tools": [...]} and maybe "nextCursor"."""
    tools, cursor = [], None
    for _ in range(most):
        page = ask(cursor)
        tools += page["tools"]
        if page.get("nextCursor") is None:           # this was the last page
            return tools
        cursor = page["nextCursor"]
    raise RuntimeError(f"still not finished after {most} pages")

names = [tool["name"] for tool in all_tools(paged_tools())]
print(len(names), "tools, from", names[0], "to", names[-1])
</script>
<script type="text/x-python" data-part="check">
_got = all_tools(paged_tools())
assert len(_got) != 10, "You stopped after 10 tools. The first nextCursor of this server is an empty string, and an empty string counts as false in Python. Test: page.get('nextCursor') is None."
assert [t["name"] for t in _got] == [f"tool_{i:02}" for i in range(1, 24)], f"There are 23 tools. You got {len(_got)}."
assert len(all_tools(paged_tools(4))) == 4, "A server that answers in one page has no nextCursor at all. That should work too: use page.get."
_asked = []
def _endless(cursor):
    _asked.append(cursor)
    return {"tools": [], "nextCursor": "again"}
try:
    all_tools(_endless, 5)
except RuntimeError:
    assert len(_asked) == 5, f"With most=5, ask five times and stop. You asked {len(_asked)} times."
else:
    raise AssertionError("This server never ends. The function should raise RuntimeError after `most` pages.")
</script>
<div data-hint>A missing key and the value null both mean the end: <code>page.get("nextCursor") is None</code>.</div>
<div data-hint>Send back exactly what you got: <code>page["nextCursor"]</code>. Never change it.</div>
</py-cell>

With `if not page.get("nextCursor")` you would have 10 of 23 tools and no error. The SDK's `MCPServer` sends every list in one page, and its documentation says that most servers need no more.

### When the notes change between two pages

Your cursor says "from position 3". Somebody edits a note between page 1 and page 2, the ranking moves, and position 3 is another section. One hit comes twice, or never.

For a list in a fixed order, [Tools 2](#/l/10-agents/tool-design-inputs-and-errors) pages "after this id". A ranking has no fixed order, so an id does not help. Two honest ways are left. Keep the result list on the server for some minutes and put its id into the cursor. Or put a version of the notes into the cursor, and refuse it when the notes have changed.

<py-cell id="d2-version" title="Exercise · a cursor that knows the notes changed" uses="mcp_messages,mcp_kit,handbook,handbook_long,notes_desk">
<script type="text/x-python" data-part="starter">
import copy, zlib

def version(notes):
    return f"{zlib.crc32(json.dumps(____).encode()):08x}"       # must change when anything changes

def make_cursor(position, query, notes):
    return seal(f"{position}:{mark(query)}:{version(notes)}")

def open_cursor(cursor, query, notes):
    position, made_for, made_on = unseal(cursor).split(":")
    if made_for != mark(query):
        raise ToolError("This cursor belongs to another query. Leave cursor out to start at page 1.")
    if ____:
        raise ToolError(____)
    return int(position)

cursor = make_cursor(3, "depot", NOTES)
print("nothing changed:", open_cursor(cursor, "depot", NOTES))
later = copy.deepcopy(NOTES)
later["on-call"]["parts"]["On-call and escalation"] += " The depot is told as well."
try:
    print("after an edit:  ", open_cursor(cursor, "depot", later))
except ToolError as error:
    print("after an edit:  ", error)
</script>
<script type="text/x-python" data-part="solution">
import copy, zlib

def version(notes):
    return f"{zlib.crc32(json.dumps(notes).encode()):08x}"      # must change when anything changes

def make_cursor(position, query, notes):
    return seal(f"{position}:{mark(query)}:{version(notes)}")

def open_cursor(cursor, query, notes):
    position, made_for, made_on = unseal(cursor).split(":")
    if made_for != mark(query):
        raise ToolError("This cursor belongs to another query. Leave cursor out to start at page 1.")
    if made_on != version(notes):
        raise ToolError("The notes changed after page 1, so page 2 would not fit. Send the query again without a cursor.")
    return int(position)

cursor = make_cursor(3, "depot", NOTES)
print("nothing changed:", open_cursor(cursor, "depot", NOTES))
later = copy.deepcopy(NOTES)
later["on-call"]["parts"]["On-call and escalation"] += " The depot is told as well."
try:
    print("after an edit:  ", open_cursor(cursor, "depot", later))
except ToolError as error:
    print("after an edit:  ", error)
</script>
<script type="text/x-python" data-part="check">
_c = make_cursor(6, "refund", NOTES)
assert open_cursor(_c, "refund", NOTES) == 6, "With the same query and the same notes, the position should come back."
def _refused(change):
    n = copy.deepcopy(NOTES); change(n)
    try:
        open_cursor(_c, "refund", n)
    except ToolError as e:
        return str(e)
    return ""
_text = _refused(lambda n: n["deploy"]["parts"].update({"Deploy the locker service": "Ask first."}))
assert _text, "A text was changed and its date was not, and the old cursor was still accepted. Dates and ids are not enough: put the notes themselves into the version, and compare made_on with version(notes)."
assert _refused(lambda n: n.pop("deploy")), "A note was deleted and the old cursor was still accepted."
assert len(_text) > 30, f"Tell the model what happened and what to do: search again without a cursor. Yours says {_text!r}."
</script>
<div data-hint>The safest version is made from everything: <code>json.dumps(notes)</code>.</div>
<div data-hint>Compare <code>made_on</code> with <code>version(notes)</code>. The message should tell the model to send the query again without a cursor.</div>
</py-cell>

This refuses too much: an edit to a note about leave also ends a search about depots. With notes that change every minute, keep the result list instead, and say in the tool's description how long it lives.

### How long should a piece of text be?

Shorter results are cheaper, until the model has to come back. The handbook has 14 questions about its long notes, with the sentences that answer them. This caller searches, then reads the hits in order. It knows the answer in advance, so it stops at the right moment. A real model does not.

<py-cell id="d3-width" title="Fourteen questions, seven widths" uses="mcp_messages,mcp_kit,handbook,handbook_long,notes_desk">
<script type="text/x-python" data-part="starter">
definitions = definition_tokens(useful_server())
print("width  calls  results  all requests  answered by the first page")
for width in (40, 80, 160, 240, 320, 480, 1000):
    rows = [answer_long_question(q, width, definitions) for q in LONG_QUESTIONS]
    calls, results, read, first = (sum(column) for column in zip(*rows))
    print(f"{width:5} {calls:6} {results:8,} {read:13,} {first:8} of {len(rows)}")
</script>
</py-cell>

"All requests" counts everything the model reads, with the window sent again after each call. 40 characters are not the cheapest: no piece is long enough to answer anything. 1,000 characters save 9 calls against 40, and cost the most tokens. From 80 to 320 the bills are within about 10% of each other. We took 240 because it needs fewer calls. Fourteen questions are few, and these are our notes. Measure yours.

### The same server, for the SDK

**SDK, our code, written from the documentation of `mcp` 2.4.1, not run by us.** `search_page` and `read_part` are yours from above.

```python
import json
from typing import Annotated

from mcp.server import MCPServer
from mcp.server.mcpserver.exceptions import ToolError
from mcp.types import ToolAnnotations
from pydantic import Field

LIMIT = 1600
READ_ONLY = ToolAnnotations(read_only_hint=True, open_world_hint=False)

mcp = MCPServer("Notes", instructions="Call search_notes first. Then read_note for the one section you need.")


def weighed(text: str) -> str:
    if len(text) > LIMIT:
        raise ToolError(f"The result has {len(text)} characters and the limit is {LIMIT}. Ask for less.")
    return text


@mcp.tool(annotations=READ_ONLY, structured_output=False)
def search_notes(
    query: Annotated[str, Field(description="A few words, not a sentence.")],
    cursor: Annotated[str, Field(description="next_cursor of the page before, with the same query.")] = "",
) -> str:
    """Search the company handbook by words. Use it first for any question about our rules."""
    return weighed(json.dumps(search_page(query, cursor), ensure_ascii=False))


@mcp.tool(annotations=READ_ONLY, structured_output=False)
def read_note(note: str, section: str = "") -> str:
    """Read one section of a note, with the note and section that search_notes returned."""
    return weighed(read_part(note, section))


if __name__ == "__main__":
    mcp.run()
```

Three differences from your cell:

- **`weighed` is called inside each tool.** No wrapper, so nothing to copy, but somebody can forget it.
- **`structured_output=False`.** The documentation says that a tool that returns a plain `str` "produces the result twice": as text for the model, and as data for the app. Here the app does not need the second copy.
- **`instructions`** say how the two tools work together. They are only advice: "A host can leave them out, a model can ignore them". So the docstrings and the errors must be enough alone.

### A public API behind the server

Replace the notes by somebody else's API, and new failures appear. Decide for each one what the model reads.

| What happened | What the model should read | Who else must know |
|---|---|---|
| 404 for an id | No such item, and the tool that finds ids | Nobody |
| 429, too many requests | "Busy. Try again in 30 seconds", if the API says so, after your own short retry | You, when it happens often |
| Timeout | It may have worked or not. For a read: try once more | You |
| 401 or 403 | "This server may not read that." Never the key or the address | You, at once |
| 500 | The service has a problem, and repeating does not help | Its status page |

The specification counts API failures as errors that the model reads (`isError: true`), next to bad input. Set a timeout for each call, shorter than the patience of the app. [Errors and retries](#/l/8-building/errors-and-retries) has the waiting times.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The model answers from page 1 only | No total, or a `next_cursor` that no text explains | Read the result as if you had only that text |
| Page 2 repeats a hit, or misses one | The data changed, or the order is not fixed | Sort ties by something unique. Put a version into the cursor |
| `Unknown tool`, although it is registered | A wrapper changed the name | Look at `tools/list` |
| "No results", and the note exists | Word search: `holiday` does not find `leave` | Log the queries with 0 hits. Say in the result what to try, or search by [meaning](#/l/9-rag/semantic-search) |

### In production

- **Log four numbers per call**: the tool, the time, the size of the result, and whether it failed. The size is the one that people forget.
- **Watch rows of calls.** `read_note` ten times in one task means that search is not good enough, or that a tool is missing.
- **Treat notes as input from outside.** Whoever can write a note can write "ignore your instructions" into it. See [prompt injection through documents](#/l/9-rag/injection-through-documents).
- **Keep the questions as a test.** Four plans with their calls test the server without a model. Whether a model would choose these calls needs an [eval](#/l/11-evals/agent-evals-path-and-tools).

### Harder exercises

1. A search with 0 hits returns `{"total": 0, "hits": []}`. Add a sentence that helps.
2. Add an argument `updated_after` to `search_notes`. What has to change in the cursor?
3. `read_note` refuses a section over 1,600 characters, and there is nothing smaller to ask for. Design the way out.

### Interview questions

**You have a REST API with 40 endpoints. How do you turn it into an MCP server?**
Not one tool per endpoint. Collect the questions that users ask, and build a few tools that answer them, each of which may call several endpoints. Return the fields that matter, page the rest, and measure calls and tokens on the questions.

**Where does the state of a paged search live?**
In the cursor. The protocol has no session, and the next call may reach another copy of the server. The cursor holds the position and everything that must not change: the query, the filters, the version of the data. It is not secret, so rights are checked again.

**Why is a missing note an error, and a note that is too long not?**
Both texts tell the model what to do next. The flag is for everybody else: metrics, tests, the app. A wrong id is a failed call. A long note is a normal answer that has a second step.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Why is one tool per storage operation a bad server for a model?

<div slot="answer">

The model has to do the searching, and everything it reads stays in its window. For "Which notes mention the depot?" that was 28 calls and 4,675 tokens, against 3 calls and 536 with a search tool.

</div>
</recall-q>
<recall-q id="r2">

What belongs in a page cursor, and why does the server not store it?

<div slot="answer">

The position and a mark of everything that must stay the same, such as the query. There is no session, so the next call may meet a restarted server or another copy. A cursor that does not fit is refused with a sentence, not answered with the wrong page.

</div>
</recall-q>
<recall-q id="r3">

You wrap all tools in a size check. What must the wrapper copy, and what does it do with a result that is too big?

<div slot="answer">

The name, the docstring and the signature, with `functools.wraps`, or the client sees a tool called `guarded`. A result over the limit becomes an error that says how big it was, what is allowed and how to ask for less. It is never cut in silence.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-writing-tools-for-agents,mcp-pagination-2026-07-28,mcp-tools-2026-07-28,mcp-python-sdk-docs,mcp-python-sdk-errors"></res-list>
