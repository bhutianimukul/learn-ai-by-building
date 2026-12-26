"""Two MCP servers over the same 27 notes: a thin one that wraps the storage, and a useful one that is made for a model.

Used by the lesson 10-agents/mcp-6-a-useful-one. The notes are the handbook of Brindle Lockers, an invented company, from
handbook.py and handbook_long.py. The servers run on MiniServer (mcp_kit.py), our hand-made server, not the official SDK.

NOTES               {id: {"title", "updated", "parts": {heading: text}}}. 25 short notes with one part, 2 long ones
thin_server()       list_notes, get_note
useful_server()     search_notes (short hits, 3 per page, with a cursor), read_note (an outline, or one section)
PLANS               four questions, and the calls that answer each one on each server. We wrote the calls. No model did.
play(server, calls) sends the calls and counts them, and the tokens of the results

Token counts are an estimate: characters divided by 4, rounded up. Standard library only.
"""
import base64
import difflib
import functools
import json
import re
import zlib

if "MiniServer" not in globals():
    from mcp_kit import MiniClient, MiniServer, ToolError
if "LONG_DOCS" not in globals():
    from handbook import DOCS
    from handbook_long import LONG_DOCS, LONG_QUESTIONS, flat, sections, sentences

PAGE = 3              # hits on one page
WIDTH = 240           # characters of text in one hit
LIMIT = 1600          # characters in one result, about 400 tokens

# ---------- the notes ----------

NOTES = {doc["id"]: {"title": doc["title"], "updated": doc["updated"], "parts": {doc["title"]: doc["text"]}} for doc in DOCS}
for _id, _day in (("incident-runbook", "2026-06-15"), ("leave-policy", "2026-01-02")):       # the days are made up too
    _parts = sections(LONG_DOCS[_id])
    NOTES[_id] = {"title": _parts[0][0], "updated": _day, "parts": {path.split(" > ")[-1]: text for path, text in _parts}}


def whole(note):
    """One note as text, with its headings."""
    return "\n\n".join(f"## {heading}\n{text}" for heading, text in NOTES[note]["parts"].items())


def estimate_tokens(obj):
    text = obj if isinstance(obj, str) else json.dumps(obj, ensure_ascii=False)
    return -(-len(text) // 4)


# ---------- the search: plain word matching ----------

COMMON = set("a an and are at be by can do does for from how i if in is it me must my of on or our that the this to we what "
             "when where which who with you your".split())


def terms(text):
    """The words that count, once each, in order. A final s is cut from words of four letters or more."""
    found = []
    for word in re.findall(r"[a-z0-9]+", text.lower()):
        word = word[:-1] if len(word) > 3 and word.endswith("s") else word
        if word not in COMMON and word not in found:
            found.append(word)
    return found


def rows_of(notes):
    return [(note, heading, terms(f"{entry['title']} {heading} {text}")) for note, entry in notes.items() for heading, text in entry["parts"].items()]


def find(query, notes=None):
    """[(note, heading)], best first. Each word of the query counts 1 / (how many sections hold it)."""
    rows, asked = rows_of(NOTES if notes is None else notes), terms(query)
    weight = {word: 1 / max(1, sum(word in held for _, _, held in rows)) for word in asked}
    scored = [(-sum(weight[word] for word in asked if word in held), i) for i, (_, _, held) in enumerate(rows)]
    return [rows[i][:2] for score, i in sorted(scored) if score < 0]


def best_sentence(parts, query):
    """The number of the sentence that holds the most words of the query. The first one wins a tie."""
    asked = terms(query)
    counts = [sum(word in terms(part) for word in asked) for part in parts]
    return counts.index(max(counts))


# ---------- the thin server: one tool per operation of the storage ----------

def list_notes() -> str:
    """List all notes."""
    return json.dumps([{"id": note, "title": entry["title"], "updated": entry["updated"]} for note, entry in NOTES.items()])


def get_note(note: str) -> str:
    """Get a note by id."""
    if note not in NOTES:
        raise ToolError("Note not found.")
    return whole(note)


def thin_server():
    mcp = MiniServer("Notes, thin")
    mcp.tool()(list_notes)
    mcp.tool()(get_note)
    return mcp


# ---------- working versions of what the lesson builds ----------

def snippet(text, query, width=WIDTH):
    """The sentence that fits the query best, and what follows it, up to `width` characters."""
    parts = sentences(text)
    start = best_sentence(parts, query)
    rest = "".join(parts[start:]).strip()
    return ("…" if start > 0 else "") + rest[:width].rstrip() + ("…" if len(rest) > width else "")


def hit(note, heading, query, width=WIDTH):
    return {"note": note, "section": heading, "updated": NOTES[note]["updated"], "text": snippet(NOTES[note]["parts"][heading], query, width)}


def seal(text):
    """Text that nobody is tempted to edit. This is packing, not encryption: anyone can unpack it."""
    return base64.urlsafe_b64encode(text.encode()).decode().rstrip("=")


def unseal(cursor):
    """The text again. Raises ValueError for anything that seal() did not make."""
    text = base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)).decode()
    if not cursor or seal(text) != cursor:
        raise ValueError("not a cursor")
    return text


def mark(query):
    """Eight characters that change when the words of the query change. A checksum against mistakes, not against attackers."""
    return f"{zlib.crc32(' '.join(terms(query)).encode()):08x}"


def search_page(query, cursor=""):
    found, start = find(query), 0
    if cursor:
        try:
            position, made_for = unseal(cursor).split(":")
            start = int(position)
        except ValueError:
            raise ToolError("This cursor is not one of ours. Leave cursor out to start at page 1.")
        if made_for != mark(query):
            raise ToolError("This cursor belongs to another query. Repeat that query, or leave cursor out to start this one at page 1.")
    page = {"total": len(found), "hits": [hit(note, heading, query) for note, heading in found[start:start + PAGE]]}
    if start + PAGE < len(found):
        page["next_cursor"] = seal(f"{start + PAGE}:{mark(query)}")
    return page


def near(name, names):
    """' Did you mean x or y?' when something is close, else nothing."""
    close = difflib.get_close_matches(name.lower(), names, n=2, cutoff=0.6)
    return f" Did you mean {' or '.join(close)}?" if close else ""


def read_part(note, section=""):
    if note not in NOTES:
        raise ToolError(f"No note {note!r}.{near(note, list(NOTES))} search_notes finds notes by their words.")
    parts = NOTES[note]["parts"]
    if not section and len(whole(note)) <= LIMIT:
        return whole(note)
    if not section:
        return "This note is long. Call read_note again with one of these sections: " + "; ".join(parts)
    if section not in parts:
        raise ToolError(f"{note} has no section {section!r}. Sections: {'; '.join(parts)}")
    return f"## {section}\n{parts[section]}"


def limited(function, limit=LIMIT):
    """The same tool, with a door: a result over the limit does not leave the server."""
    @functools.wraps(function)
    def guarded(**arguments):
        text = function(**arguments)
        if len(text) > limit:
            raise ToolError(f"The result has {len(text)} characters and the limit is {limit}. Ask for less: one section, or a narrower query.")
        return text
    return guarded


def search_notes(query: str, cursor: str = "") -> str:
    """Search the company handbook by words. Use it first for any question about our rules, lockers or incidents.
    Returns the number of matching sections and three hits. For more, repeat the query with next_cursor as cursor."""
    return json.dumps(search_page(query, cursor), ensure_ascii=False)


def read_note(note: str, section: str = "") -> str:
    """Read one section of a note, with the note and section that search_notes returned.
    Without a section, a short note comes back whole and a long one as a list of its sections."""
    return read_part(note, section)


def useful_server(tools=(search_notes, read_note)):
    mcp = MiniServer("Notes")
    for function in tools:
        mcp.tool()(limited(function))
    return mcp


# ---------- four questions, two servers ----------

NEXT = object()       # "the next_cursor of the answer before"

PLANS = [
    {"question": "By what time must I report that I am ill?", "evidence": "Tell your manager before 09:30 on the first day.",
     "thin": [("list_notes", {}), ("get_note", {"note": "leave-policy"})],
     "useful": [("search_notes", {"query": "report ill"}), ("read_note", {"note": "leave-policy", "section": "Sick leave"})]},
    {"question": "How quickly must I acknowledge a page?", "evidence": "Acknowledge a page within 5 minutes.",
     "thin": [("list_notes", {}), ("get_note", {"note": "on-call"})],
     "useful": [("search_notes", {"query": "acknowledge a page"})]},
    {"question": "How soon must the first update of a SEV2 be posted?", "evidence": "| SEV2 | 20 minutes |",
     "thin": [("list_notes", {}), ("get_note", {"note": "incident-runbook"})],
     "useful": [("search_notes", {"query": "SEV2 first update"})]},
    {"question": "Which notes mention the depot?", "evidence": "parcel-size",
     "thin": [("list_notes", {})] + [("get_note", {"note": note}) for note in NOTES],
     "useful": [("search_notes", {"query": "depot"}), ("search_notes", {"query": "depot", "cursor": NEXT}), ("search_notes", {"query": "depot", "cursor": NEXT})]},
]


def play(server, calls):
    """Send the calls one after the other. {"calls", "tokens" of all results, "text" of all results}"""
    client, texts = MiniClient(server), []
    for name, arguments in calls:
        arguments = {key: json.loads(texts[-1])["next_cursor"] if value is NEXT else value for key, value in arguments.items()}
        result = client.ask("tools/call", {"name": name, "arguments": arguments})["result"]
        texts.append(result["content"][0]["text"])
        assert not result["isError"], texts[-1]
    return {"calls": len(texts), "tokens": sum(map(estimate_tokens, texts)), "text": "\n".join(texts)}


def definition_tokens(server):
    return estimate_tokens(MiniClient(server).ask("tools/list")["result"]["tools"])


def compare(server):
    """The table of step 4."""
    print(f"{'':52}{'thin':>16}{'useful':>16}")
    print(f"{'tool definitions, on every request':52}{definition_tokens(thin_server()):>9} tokens{definition_tokens(server):>9} tokens")
    for plan in PLANS:
        thin, useful = play(thin_server(), plan["thin"]), play(server, plan["useful"])
        assert plan["evidence"] in thin["text"] and plan["evidence"] in useful["text"], plan["question"]
        print(f"{plan['question']:52}{thin['calls']:>3} calls {thin['tokens']:>6}{useful['calls']:>3} calls {useful['tokens']:>6}")


# ---------- how long should a snippet be? ----------

def answer_long_question(q, width, start=0):
    """A caller with one rule: search, then read the hits in order until the evidence is there. It knows what the evidence
    is, so it stops at the right moment. A real model may stop too early or read on. Returns (calls, tokens of the results,
    tokens read in all requests together, was the first page enough)."""
    window, seen, found = start + estimate_tokens(q["text"]), "", find(q["text"])[:PAGE]
    calls, results, read = 0, 0, window
    pages = [json.dumps({"hits": [hit(note, heading, q["text"], width) for note, heading in found]}, ensure_ascii=False)]
    pages += [f"## {heading}\n{NOTES[note]['parts'][heading]}" for note, heading in found]
    seen = " ".join(f"{h['section']} {h['text']}" for h in json.loads(pages[0])["hits"])
    for i, page in enumerate(pages):
        calls, results, window = calls + 1, results + estimate_tokens(page), window + estimate_tokens(page)
        read += window                                          # the next request sends everything again
        seen += " " + (page if i else "")
        if all(flat(piece) in flat(seen) for piece in q["evidence"]):
            break
    return calls, results, read, i == 0


def paged_tools(count=23, size=10):
    """A server whose tools/list comes in pages. Its first cursor is an empty string, which the specification allows."""
    names = [f"tool_{i:02}" for i in range(1, count + 1)]
    cursors = {None: 0, "": size, "b": 2 * size}
    following = {0: "", size: "b"}

    def ask(cursor=None):
        if cursor not in cursors:
            raise ValueError(f"-32602 Invalid params: unknown cursor {cursor!r}")
        start = cursors[cursor]
        page = {"tools": [{"name": name} for name in names[start:start + size]]}
        return {**page, "nextCursor": following[start]} if start in following else page
    return ask
