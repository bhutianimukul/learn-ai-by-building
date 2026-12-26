---
id: 10-agents/mcp-8-old-against-new
title: MCP 8: old against new
build: An MCP server from June 2025, moved to the protocol of July 2026 without breaking its old clients. State moves into a handle, answers get their new fields, and one server speaks both. Then a checker that finds the signs of an outdated tutorial, and its limits.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["tool-calling-basics", "stateless-api"]
widget: mcp-8-old-against-new
sources:
  - MCP specification 2026-07-28, key changes | https://modelcontextprotocol.io/specification/2026-07-28/changelog | 2026-07-28
  - MCP specification 2026-07-28, versioning and compatibility | https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning | 2026-07-28
  - MCP specification 2026-07-28, multi round-trip requests | https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr | 2026-07-28
  - MCP specification 2026-07-28, deprecated features | https://modelcontextprotocol.io/specification/2026-07-28/deprecated | 2026-07-28
  - MCP specification 2025-11-25, key changes | https://modelcontextprotocol.io/specification/2025-11-25/changelog | 2025-11-25
  - MCP specification 2025-06-18, lifecycle | https://modelcontextprotocol.io/specification/2025-06-18/basic/lifecycle | 2025-06-18
  - MCP Python SDK, migration guide | https://py.sdk.modelcontextprotocol.io/migration/ | opened 2026-12-26
  - MCP Python SDK, serving legacy clients | https://py.sdk.modelcontextprotocol.io/run/legacy-clients/ | opened 2026-12-26
---

You find a good MCP tutorial. You follow it, and the client says `Not initialized`, or the notes of one user turn up at another. The tutorial was right when it was written. In July 2026 the protocol dropped its opening hello and its memory. In this lesson you move a server across that line, keep its old clients alive, and build a checker for old instructions.

### What runs on this page

- **Both servers are ours**, small and in plain Python. The old one follows the specification of 2025-06-18, the new one that of 2026-07-28. Neither is an official SDK, and no real client was run against them.
- **Nothing starts a process or opens a connection.** Messages are lines of text that go into a function.
- **No model runs.** This lesson is about programs that talk to each other.
- Each message was explained in [MCP 2](#/l/10-agents/mcp-2-messages-by-hand). You can follow without it.

## Predict

A server from 2025 starts every connection with a hello. A new client sends no hello: its first message is already the question "Which tools do you have?".

<predict-q id="p-meet" kind="choice">

The new client meets the old server. Neither knows about the other era. What happens?

- It works: both speak MCP and JSON
- <span data-correct>It fails: the server waits for a hello that never comes</span>
- The server switches to the newer version

<div slot="reveal">

**It fails.** The specification's table lists this pair as "Fails", and the reverse pair too. The text format is the same, the opening is not. It works as soon as **one** of the two speaks both. In this lesson that will be your server.

</div>
</predict-q>

## Play

1. Choose an **old** client and a **new** server. Then find every pair that fails. How many are there?
2. Make the server speak **both**. Which clients work now?
3. Paste a piece of an MCP tutorial into the box, or press one of the samples. Which signs does it show?

<era-desk id="eras"></era-desk>

The player sends the messages of the pair that you chose.

<flow-player flow="who-can-talk" input-from="#eras" title="The opening of a connection, for your pair"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 236" role="img" aria-label="Old: a phone call. Hello, then talk, and the other side remembers. New: letters. Each letter carries everything.">
  <text x="10" y="34" font-size="20">until 2025: a phone call</text>
  <path class="ink" d="M14 62 L110 62 M100 55 L112 62 L100 69"/>
  <text x="124" y="68" font-size="18">hello</text>
  <path class="ink" d="M14 88 L110 88 M100 81 L112 88 L100 95"/>
  <text x="124" y="94" font-size="18">add a note</text>
  <text x="14" y="120" font-size="16" class="soft">it knows who I am</text>
  <text x="10" y="164" font-size="20">2026: letters</text>
  <path class="ink" d="M14 180 L78 180 L78 216 L14 216 Z M14 180 L46 200 L78 180"/>
  <text x="92" y="196" font-size="17">who, version, which</text>
  <text x="92" y="218" font-size="17">incident, the note</text>
  <path class="ink hl" d="M90 224 Q160 231 236 223"/>
</svg>
</figure>

Up to revision 2025-11-25, MCP worked like a phone call. The client says hello with `initialize`, with its version in `params`. The server answers with a version, the client confirms with `notifications/initialized`, which gets no answer, and then the server remembers the connection. The specification calls these versions **legacy**.

Since revision 2026-07-28 it works like letters. There is no hello. Each request carries its version and the client's abilities, and the server answers it alone. These versions are called **modern**. A program that speaks both is [[dual-era|dual-era]].

Why the change? A server with a memory is hard to copy. If a second copy answers the next request, it knows nothing. It is the known problem of a web server that keeps logins in its own memory. The comparison holds well here, and so does the cure: keep nothing in the process.

So three things in an old server must change:

| Old | New |
|---|---|
| Notes, baskets, positions in the memory of a connection | Stored under an id, which each call passes as an argument |
| Version agreed once | Version in every request, and new fields in every result |
| The server asks the client in the middle of a call | The call ends with a question, and is sent again with the answer |

<predict-q id="p-first" kind="choice">

You can do these in any order. Which one can go live **today**, with only old clients around?

- <span data-correct>The id for stored state</span>
- The new fields in every result
- The server that no longer needs a hello

<div slot="reveal">

**The id.** It is only a change of your tools: one more argument. The old protocol can carry it. So a migration does not need one big day. Move the state first, add the new way of speaking next, and close the old one last.

</div>
</predict-q>

## Code along

Four steps, in that order. The server keeps notes about an incident. Replace each `____` and press **Run**.

Already loaded: `connect_old(tools)` opens an old connection to a fresh copy of the server, hello included. `old_request` and `request` write an old and a new request. `said` reads the text of an answer. A tool is a pair: its definition, and a function that gets the `arguments`.

### Step 1: the state gets a name

`DATABASE` stands for a store that all copies of your server share. `open_incident` puts an empty list there and returns its id. This id is a [[handle|state-handle]]: a name for stored state, which the model passes back in each call.

<py-cell id="s1-handle" title="Step 1 · from the connection into a handle" uses="mcp_messages,mcp_eras">
<script type="text/x-python" data-part="starter">
def add_note(arguments):
    notes = DATABASE.get(____)                           # which incident?
    if notes is None:
        return text_result("Unknown incident_id. Call open_incident first and pass on its incident_id.", ____)
    notes.append(arguments["text"])
    return text_result(f"{len(notes)} notes")

def call(name, **arguments):
    return old_request(1, "tools/call", {"name": name, "arguments": arguments})

print("before: the notes live in the connection")
door = connect_old(session_tools())
print("  ", said(door.handle(call("add_note", text="checkout is slow"))))
door = connect_old(session_tools())                      # the server was restarted
print("   after a restart:", said(door.handle(call("read_notes"))))

print("now: the notes have an id")
tools = [(OPEN, open_incident), (ADD, add_note), (READ, read_notes)]
door = connect_old(tools)
incident = json.loads(said(door.handle(call("open_incident"))))["incident_id"]
print("  ", incident, "|", said(door.handle(call("add_note", incident_id=incident, text="checkout is slow"))))
door = connect_old(tools)
print("   after a restart:", said(door.handle(call("read_notes", incident_id=incident))))
print("   no id:", said(door.handle(call("add_note", text="lost"))))
</script>
<script type="text/x-python" data-part="solution">
def add_note(arguments):
    notes = DATABASE.get(arguments.get("incident_id"))   # which incident?
    if notes is None:
        return text_result("Unknown incident_id. Call open_incident first and pass on its incident_id.", True)
    notes.append(arguments["text"])
    return text_result(f"{len(notes)} notes")

def call(name, **arguments):
    return old_request(1, "tools/call", {"name": name, "arguments": arguments})

print("before: the notes live in the connection")
door = connect_old(session_tools())
print("  ", said(door.handle(call("add_note", text="checkout is slow"))))
door = connect_old(session_tools())                      # the server was restarted
print("   after a restart:", said(door.handle(call("read_notes"))))

print("now: the notes have an id")
tools = [(OPEN, open_incident), (ADD, add_note), (READ, read_notes)]
door = connect_old(tools)
incident = json.loads(said(door.handle(call("open_incident"))))["incident_id"]
print("  ", incident, "|", said(door.handle(call("add_note", incident_id=incident, text="checkout is slow"))))
door = connect_old(tools)
print("   after a restart:", said(door.handle(call("read_notes", incident_id=incident))))
print("   no id:", said(door.handle(call("add_note", text="lost"))))
</script>
<script type="text/x-python" data-part="check">
DATABASE.update(a=[], b=[])
assert add_note({"incident_id": "a", "text": "x"})["isError"] is False and DATABASE["a"] == ["x"] and DATABASE["b"] == [], f"A note for incident a belongs into a, and only there. The database now holds {DATABASE}. Look up arguments.get('incident_id')."
_r = add_note({"incident_id": "zzz", "text": "x"})
assert _r["isError"] is True, "An unknown id is a failed tool call: pass True, so that the model reads the sentence as an error and can repair its call."
try:
    _r = add_note({"text": "x"})
except KeyError:
    raise AssertionError("A call without an id must not crash. Use arguments.get(...), not arguments[...].")
assert _r["isError"] is True, "A call without an id is a failed call as well."
</script>
<div data-hint><code>arguments.get("incident_id")</code> is None when the model forgot it, and then the lookup finds nothing.</div>
<div data-hint>The second value of <code>text_result</code> says whether the call failed: <code>True</code>.</div>
</py-cell>

The protocol is still the old one, and the notes survive the restart. A handle is a name, not a key: in a real server, check on every call that this user may see this incident, and make the id long and random.

### Step 2: the new answer

Now a second way of speaking. The function `answer` lists and runs the tools, as before. Around it, a 2026-07-28 request needs a check of its version, and the result needs new fields.

<py-cell id="s2-modern" title="Step 2 · answer one modern request" uses="mcp_messages,mcp_eras">
<script type="text/x-python" data-part="starter">
def modern(message, tools, speaks=("2026-07-28",)):
    id, meta = message["id"], message["params"]["_meta"]
    if not isinstance(meta.get(CAPABILITIES_KEY), dict):
        return error_message(id, -32602, "Missing required _meta field: clientCapabilities")
    if meta[VERSION_KEY] not in speaks:
        return error_message(id, -32022, "Unsupported protocol version", {"supported": ____, "requested": meta[VERSION_KEY]})
    try:
        if message["method"] == "server/discover":       # new, and every server must have it
            fields = {"supportedVersions": list(speaks), "capabilities": {"tools": {}}}
        else:
            fields = answer(message["method"], message["params"], tools)
    except ProtocolError as problem:
        return error_message(id, problem.code, problem.message)
    fields = {"resultType": ____, **fields}
    if message["method"] in ("server/discover", "tools/list"):
        fields |= {____: 60000, "cacheScope": "public"}  # may be kept for one minute, by anybody
    return {"jsonrpc": "2.0", "id": id, "result": {**fields, "_meta": {SERVER_KEY: SERVER}}}

for method in ("server/discover", "tools/list"):
    asked = request(1, method)
    print(method)
    checklist(modern(asked, TOOLS), asked)
print(modern(request(2, "tools/list", version="2025-06-18"), TOOLS)["error"])
print(modern(request(3, "ping"), TOOLS)["error"])
</script>
<script type="text/x-python" data-part="solution">
def modern(message, tools, speaks=("2026-07-28",)):
    id, meta = message["id"], message["params"]["_meta"]
    if not isinstance(meta.get(CAPABILITIES_KEY), dict):
        return error_message(id, -32602, "Missing required _meta field: clientCapabilities")
    if meta[VERSION_KEY] not in speaks:
        return error_message(id, -32022, "Unsupported protocol version", {"supported": list(speaks), "requested": meta[VERSION_KEY]})
    try:
        if message["method"] == "server/discover":       # new, and every server must have it
            fields = {"supportedVersions": list(speaks), "capabilities": {"tools": {}}}
        else:
            fields = answer(message["method"], message["params"], tools)
    except ProtocolError as problem:
        return error_message(id, problem.code, problem.message)
    fields = {"resultType": "complete", **fields}
    if message["method"] in ("server/discover", "tools/list"):
        fields |= {"ttlMs": 60000, "cacheScope": "public"}  # may be kept for one minute, by anybody
    return {"jsonrpc": "2.0", "id": id, "result": {**fields, "_meta": {SERVER_KEY: SERVER}}}

for method in ("server/discover", "tools/list"):
    asked = request(1, method)
    print(method)
    checklist(modern(asked, TOOLS), asked)
print(modern(request(2, "tools/list", version="2025-06-18"), TOOLS)["error"])
print(modern(request(3, "ping"), TOOLS)["error"])
</script>
<script type="text/x-python" data-part="check">
for _method, _params in [("server/discover", {}), ("tools/list", {}), ("tools/call", {"name": "open_incident", "arguments": {}})]:
    _q = request(7, _method, _params)
    _kind = modern(_q, TOOLS)["result"].get("resultType")
    assert _kind == "complete", f"The answer to {_method} is finished, so its resultType is 'complete'. Yours is {_kind!r}."
    _broken = [rule for holds, level, rule, *_ in review(modern(_q, TOOLS), _q) if not holds]
    assert not _broken, f"The answer to {_method} breaks: {_broken}. server/discover and tools/list need ttlMs and cacheScope."
_e = modern(request(8, "tools/list", version="2025-06-18"), TOOLS, speaks=("2026-07-28", "2099-01-01"))["error"]
assert _e["data"]["supported"] == ["2026-07-28", "2099-01-01"], f"The error should list every version this server speaks, so that the client can choose. Yours: {_e['data']['supported']}. Use list(speaks)."
</script>
<div data-hint>A result that is finished has the type <code>"complete"</code>. The versions are <code>list(speaks)</code>.</div>
<div data-hint>The field that says how long an answer may be kept, in milliseconds, is <code>"ttlMs"</code>.</div>
</py-cell>

`checklist` was written for [MCP 2](#/l/10-agents/mcp-2-messages-by-hand) and holds the rules of the specification. `ping` gets "Method not found": it was removed. The tools did not change at all.

### Step 3: one server, two doors

Old clients cannot learn the new way. So let both in. The specification: "A request carrying modern per-request `_meta` is served statelessly". And `initialize` opens the old way.

Careful: `_meta` alone is no proof. Old requests may have one too, for example with a token for progress messages. Only the protocol version in it, under the key `io.modelcontextprotocol/protocolVersion`, decides.

<py-cell id="s3-doors" title="Step 3 · which door?" uses="mcp_messages,mcp_eras" needs="s2-modern">
<script type="text/x-python" data-part="starter">
def two_doors(tools):
    """A server for one connection. Returns handle(line) -> the answer as a line, or None."""
    old = OldDoor(tools)                                 # remembers the hello of THIS connection

    def handle(line):
        message = json.loads(line)
        meta = message.get("params", {}).get("_meta", {})
        if ____:
            if "id" not in message:
                return None                              # a notification gets no answer
            return encode(modern(message, tools))
        return ____                                      # everything else, the hello too
    return handle

server = two_doors(TOOLS)
def show(label, line):
    line = server(line)
    result = json.loads(line) if line else {}
    print(f"{label:26}", result.get("error", {}).get("message") or list(result.get("result", {})) or "no answer")

show("new client, no hello:", encode(request(1, "tools/list")))
show("old client, no hello:", old_request(2, "tools/list"))
for line in hello():
    show("old client, hello:", line)
show("old client, tools:", old_request(3, "tools/list"))
show("new client, same server:", encode(request(4, "tools/list")))
</script>
<script type="text/x-python" data-part="solution">
def two_doors(tools):
    """A server for one connection. Returns handle(line) -> the answer as a line, or None."""
    old = OldDoor(tools)                                 # remembers the hello of THIS connection

    def handle(line):
        message = json.loads(line)
        meta = message.get("params", {}).get("_meta", {})
        if VERSION_KEY in meta:
            if "id" not in message:
                return None                              # a notification gets no answer
            return encode(modern(message, tools))
        return old.handle(line)                          # everything else, the hello too
    return handle

server = two_doors(TOOLS)
def show(label, line):
    line = server(line)
    result = json.loads(line) if line else {}
    print(f"{label:26}", result.get("error", {}).get("message") or list(result.get("result", {})) or "no answer")

show("new client, no hello:", encode(request(1, "tools/list")))
show("old client, no hello:", old_request(2, "tools/list"))
for line in hello():
    show("old client, hello:", line)
show("old client, tools:", old_request(3, "tools/list"))
show("new client, same server:", encode(request(4, "tools/list")))
</script>
<script type="text/x-python" data-part="check">
_s = two_doors(TOOLS)
_r = json.loads(_s(encode(request(1, "tools/list"))))
assert _r.get("result", {}).get("resultType") == "complete", f"A request with the protocol version in _meta goes to modern(message, tools). The answer was {str(_r)[:120]}."
for _line in hello():
    _s(_line)
_p = json.loads(_s(old_request(2, "tools/list", {"_meta": {"progressToken": "a"}})) or "{}")
assert "result" in _p and "resultType" not in _p["result"], "This old request carries a _meta with a progress token and no version. It belongs to the old door. Ask for VERSION_KEY in meta, not for meta alone, and return old.handle(line)."
_r = json.loads(_s(encode(request(3, "tools/list"))))
assert _r["result"].get("resultType") == "complete", "After an old hello, a modern request should still get a modern answer. Decide for each message."
</script>
<div data-hint>The deciding question: <code>VERSION_KEY in meta</code>.</div>
<div data-hint>The old door takes the line as it is: <code>old.handle(line)</code>.</div>
</py-cell>

Both eras use the same tools and the same database. That is the reason for step 1: without it, you would have to keep two kinds of state.

### Step 4: date a tutorial

Some words appear only in old instructions, others only in new ones. `OLD_SIGNS` and `NEW_SIGNS` hold seven of each, for example `mcp.server.fastmcp`, the import of the Python SDK 1. `signs(text, OLD_SIGNS)` returns those it finds.

<py-cell id="s4-date" title="Step 4 · old, new, or read it" uses="mcp_messages,mcp_eras">
<script type="text/x-python" data-part="starter">
def date_it(text):
    old, new = signs(text, OLD_SIGNS), signs(text, NEW_SIGNS)
    if ____:
        return "both: read it", old + new                # it may explain the change
    if old:
        return ____, old
    if new:
        return "new", new
    return ____, []

for name, text in SAMPLES.items():
    print(f"{name}\n   {date_it(text)}")
</script>
<script type="text/x-python" data-part="solution">
def date_it(text):
    old, new = signs(text, OLD_SIGNS), signs(text, NEW_SIGNS)
    if old and new:
        return "both: read it", old + new                # it may explain the change
    if old:
        return "old", old
    if new:
        return "new", new
    return "no sign", []

for name, text in SAMPLES.items():
    print(f"{name}\n   {date_it(text)}")
</script>
<script type="text/x-python" data-part="check">
assert date_it("session.initialize()")[0] == "old", "Only an old sign: the answer is 'old'."
assert date_it('"resultType": "complete"')[0] == "new", "Only a new sign: the answer is 'new'."
assert date_it('"initialize" was removed. Use server/discover.')[0].startswith("both"), "This text has signs of both. It explains the change, so it is not old. Test for both first."
assert date_it("Give your tools clear names.")[0] == "no sign", f"Without any sign you know nothing about the date, so say 'no sign'. You said {date_it('Give your tools clear names.')[0]!r}."
</script>
<div data-hint>Both first: <code>old and new</code>.</div>
<div data-hint>The other two answers are <code>"old"</code> and <code>"no sign"</code>.</div>
</py-cell>

We ran these signs on twelve full pages of the specification. Of the four pages from 2025-06-18, two were "old" and two showed **no sign**. Of the eight from 2026-07-28, three were "new", four were "both", because they explain the change, and one had no sign. No page got the wrong era, and 7 of the 12 got no clear answer. So use it to sort, not to decide.

<figure class="hand-note">
<svg viewBox="0 0 470 178" role="img" aria-label="Three steps, each live on its own. One: state gets an id, old clients only. Two: second door, both clients. Three: close the old door when nobody uses it.">
  <text x="10" y="36" font-size="20">1  state gets an id</text>
  <text x="250" y="36" font-size="17" class="soft">live, old clients only</text>
  <path class="ink" d="M24 48 L24 70 M17 61 L24 72 L31 61"/>
  <text x="10" y="96" font-size="20">2  a second door</text>
  <text x="250" y="96" font-size="17" class="soft">live, old and new</text>
  <path class="ink" d="M24 108 L24 130 M17 121 L24 132 L31 121"/>
  <text x="10" y="156" font-size="20">3  close the old one</text>
  <text x="250" y="156" font-size="17" class="soft">when nobody knocks</text>
  <path class="ink hl" d="M34 164 Q110 171 196 163"/>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: just change the date.** A colleague has a faster plan. In the old server they replace `"2025-06-18"` by `"2026-07-28"`, and announce that it speaks the new version.

<predict-q id="b1-p" kind="choice">

A new client asks this server for its tools. What does it get?

- The tools, because the version fits now
- "Unsupported protocol version"
- <span data-correct>"Not initialized"</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a new date on an old server" uses="mcp_messages,mcp_eras">
<script type="text/x-python" data-part="starter">
door = OldDoor(TOOLS, version="2026-07-28")              # the only change
asked = request(1, "tools/list")
print("a new client asks:", json.loads(door.handle(encode(asked)))["error"]["message"])

for line in hello("2026-07-28"):                         # suppose somebody says hello for it
    door.handle(line)
reply = json.loads(door.handle(encode(asked)))
print("after a hello:", list(reply["result"]))
checklist(reply, asked)
</script>
</py-cell>

<div slot="why">

**"Not initialized".** The server still waits for a hello, and the new client will never send one. Even after a hello the answer breaks a rule: `resultType` is missing. The two cache fields are missing as well.

A version is a promise about behaviour. The date is its name. Worse, the old server now claims in its hello that it speaks 2026-07-28, a version that has no hello. An honest old server helps a client more: one that speaks both can then fall back.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: new words, old design.** This tutorial uses the new Python SDK. Your checker says "new". The code keeps its notes in a list at the top of the file.

<predict-q id="b2-p" kind="number" answer="1" accept="1|one">

The server runs in two copies behind one address. Two notes are added, and each lands on another copy. The second call returns "… notes". Which number?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · two copies, one list each" uses="mcp_messages,mcp_eras" needs="s4-date">
<script type="text/x-python" data-part="starter">
print(NEW_LOOKING)
print("\nthe checker says:", date_it(NEW_LOOKING))

def call(name, **arguments):
    return encode(request(1, "tools/call", {"name": name, "arguments": arguments}))

copy_a, copy_b = new_only(session_tools()), new_only(session_tools())       # the same design, on our own server
print("Ana, copy A:", said(copy_a(call("add_note", text="checkout is slow"))))
print("Ana, copy B:", said(copy_b(call("add_note", text="rolled back v412"))))
print("Ben, copy A:", said(copy_a(call("read_notes"))))
</script>
</py-cell>

<div slot="why">

**1.** Each copy has its own list. And there is a second fault: Ben, who has never added anything, reads Ana's note. With the old local servers this list was harmless, because each client started its own process. A server on the network answers everybody from one process.

Every message here is correct 2026-07-28. No checker of words or of messages can see this. So the most important line of the checklist is a question for you: **where does this code keep what it must remember?**

</div>
</break-it>

## In real models

What we expect to last:

- **Old and new will meet for years.** Somebody always updates later than you.
- **State outside the process.** It survives a restart, a second copy and the next protocol.
- **Tools and protocol are two layers.** If your tools know nothing about the version, a migration touches one layer.
- **Dates before details.** Look at the version of a page before you copy its code.

<right-now checked="2026-12-26">

**From 2025-06-18 to 2026-07-28**, on 26 December 2026. There is a revision between them, 2025-11-25. <claim-tag kind="documented"></claim-tag>

| In your old server | Since | Do this |
|---|---|---|
| Wrong arguments give a protocol error | 2025-11-25 | Give a failed tool result, so that the model can correct itself |
| `initialize`, `notifications/initialized`, `ping` | 2026-07-28 | Remove, or keep behind the old door |
| `Mcp-Session-Id`, state per connection | 2026-07-28 | A handle in the arguments |
| The server sends `elicitation/create` during a call | 2026-07-28 | Answer with `input_required` |
| Results as they are | 2026-07-28 | Add `resultType`. Lists and `server/discover` also need `ttlMs` and `cacheScope` |
| `resources/subscribe` | 2026-07-28 | `subscriptions/listen` |
| "Resource not found" as `-32002` | 2026-07-28 | `-32602` |
| Roots, Sampling, Logging | 2026-07-28 | Deprecated. They still work, and can be removed from 2027-07-28 on |

**The official Python SDK opens both doors for you.** In version 2, one HTTP app "serves both protocol eras", and routes each request by its version header. `FastMCP` is now `MCPServer`, and the old import fails.

Sources: [changes in 2025-11-25](https://modelcontextprotocol.io/specification/2025-11-25/changelog) · [changes in 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/changelog) · [deprecated features](https://modelcontextprotocol.io/specification/2026-07-28/deprecated) · [serving legacy clients](https://py.sdk.modelcontextprotocol.io/run/legacy-clients/) · [migration guide](https://py.sdk.modelcontextprotocol.io/migration/)

</right-now>

**The checklist for any MCP tutorial**

1. **Date and revision.** Before 2026-07-28 it cannot know the new protocol. No date: look for the revision in its links.
2. **The opening.** Does it begin with `initialize`? Old, unless it explains the change.
3. **The import.** `mcp.server.fastmcp` belongs to version 1 of the Python SDK.
4. **State.** Is there a list or dictionary at the top of the file, or something kept per session?
5. **Questions in the middle.** Does the server ask the client during a call?
6. **Your own SDK version.** Then read the migration guide of exactly that step.

## Go deeper

### A question in the middle of a tool

The old server could send the client a request during a call and wait. That needs an open line back to the client, and a process that waits. In the new way the call **ends** with the question. The client asks its user, and sends the same call again with `inputResponses`.

`close_incident` must ask first. `params` is what arrives with `tools/call`.

<py-cell id="d1-ask" title="Exercise · end with a question" uses="mcp_messages,mcp_eras">
<script type="text/x-python" data-part="starter">
CLOSED = []

def close_incident(params):
    incident = params["arguments"]["incident_id"]
    if "elicitation" not in params["_meta"][CAPABILITIES_KEY]:
        raise ProtocolError(-32021, "This tool has to ask the user", {"requiredCapabilities": {"elicitation": {"form": {}}}})
    reply = params.get("inputResponses", {}).get("sure")
    if reply is None:                                    # the first time: ask
        form = {"type": "object", "properties": {"yes": {"type": "boolean"}}, "required": ["yes"]}
        return {"resultType": ____, "inputRequests": {"sure": {
            "method": "elicitation/create", "params": {"mode": "form", "message": f"Close {incident}?", "requestedSchema": form}}}}
    if ____:                                             # the user accepted the form AND said yes
        CLOSED.append(incident)
        return {"resultType": "complete", **text_result(f"{incident} closed")}
    return {"resultType": "complete", **text_result("Not closed: the user did not agree", True)}

def send(id, **more):
    asked = request(id, "tools/call", {"name": "close_incident", "arguments": {"incident_id": "inc_1"}, **more}, capabilities={"elicitation": {}})
    return close_incident(asked["params"])

first = send(1)
print(first["resultType"], "|", first["inputRequests"]["sure"]["params"]["message"], "| closed:", CLOSED)
second = send(2, inputResponses={"sure": {"action": "accept", "content": {"yes": True}}})
print(second["resultType"], "|", second["content"][0]["text"], "| closed:", CLOSED)
</script>
<script type="text/x-python" data-part="solution">
CLOSED = []

def close_incident(params):
    incident = params["arguments"]["incident_id"]
    if "elicitation" not in params["_meta"][CAPABILITIES_KEY]:
        raise ProtocolError(-32021, "This tool has to ask the user", {"requiredCapabilities": {"elicitation": {"form": {}}}})
    reply = params.get("inputResponses", {}).get("sure")
    if reply is None:                                    # the first time: ask
        form = {"type": "object", "properties": {"yes": {"type": "boolean"}}, "required": ["yes"]}
        return {"resultType": "input_required", "inputRequests": {"sure": {
            "method": "elicitation/create", "params": {"mode": "form", "message": f"Close {incident}?", "requestedSchema": form}}}}
    if reply.get("action") == "accept" and reply.get("content", {}).get("yes") is True:      # the user accepted the form AND said yes
        CLOSED.append(incident)
        return {"resultType": "complete", **text_result(f"{incident} closed")}
    return {"resultType": "complete", **text_result("Not closed: the user did not agree", True)}

def send(id, **more):
    asked = request(id, "tools/call", {"name": "close_incident", "arguments": {"incident_id": "inc_1"}, **more}, capabilities={"elicitation": {}})
    return close_incident(asked["params"])

first = send(1)
print(first["resultType"], "|", first["inputRequests"]["sure"]["params"]["message"], "| closed:", CLOSED)
second = send(2, inputResponses={"sure": {"action": "accept", "content": {"yes": True}}})
print(second["resultType"], "|", second["content"][0]["text"], "| closed:", CLOSED)
</script>
<script type="text/x-python" data-part="check">
CLOSED.clear()
assert send(3)["resultType"] == "input_required" and CLOSED == [], "The first call only asks. Its resultType is 'input_required', and nothing is closed yet."
assert send(4, inputResponses={"sure": {"action": "accept", "content": {"yes": False}}})["isError"] and CLOSED == [], "The user sent the form with 'yes' switched off. That is a no. Look into content, not only at the action."
assert send(5, inputResponses={"sure": {"action": "decline"}})["isError"] and CLOSED == [], "The user declined, so there is no content. That is a no as well, and it must not crash."
assert not send(6, inputResponses={"sure": {"action": "accept", "content": {"yes": True}}})["isError"] and CLOSED == ["inc_1"], f"Accepted with yes: close it once. Closed: {CLOSED}."
</script>
<div data-hint>The type of an unfinished result is <code>"input_required"</code>.</div>
<div data-hint>Two conditions: <code>reply.get("action") == "accept"</code>, and <code>yes</code> in <code>reply.get("content", {})</code> is True.</div>
</py-cell>

Between the two calls the server remembers nothing. Here the arguments say everything it needs. If it must keep more, it puts a sealed note called `requestState` into its answer, and the client sends it back unchanged. MCP 2 builds that.

Watch out for work done before the question. The function runs **twice** from the top. If it writes to the database first and asks afterwards, it writes twice.

### A client that finds out

Your side may be the client. Then you meet servers of both eras. The specification's way for local servers: send `server/discover` first, and read the reaction.

| Reaction | The server is |
|---|---|
| A result | New |
| An error that only new servers know, such as `-32022` | New. Choose one of its versions |
| Any other error, or silence | Old. Say hello |

The fallback "**MUST NOT** be keyed to one specific error code", because old servers answer an unknown first message in many ways.

<py-cell id="d2-probe" title="Exercise · probe, then speak" uses="mcp_messages,mcp_eras">
<script type="text/x-python" data-part="starter">
ONLY_NEW = {-32020, -32021, -32022}                      # wrong header, missing ability, unsupported version

def era_of(handle):
    line = handle(encode(request(1, "server/discover")))
    if line is None:                                     # no answer in time
        return ____
    reply = json.loads(line)
    if "result" in reply or ____:
        return "new"
    return "old"

def error_server(code):
    return lambda line: encode(error_message(json.loads(line)["id"], code, "no"))

for name, handle in {"our old server": OldDoor(TOOLS).handle, "our new server": new_only(TOOLS), "both doors": two_doors(TOOLS),
                     "a silent server": lambda line: None, "speaks a later version": error_server(-32022)}.items():
    print(f"{name:24}{era_of(handle)}")
</script>
<script type="text/x-python" data-part="solution">
ONLY_NEW = {-32020, -32021, -32022}                      # wrong header, missing ability, unsupported version

def era_of(handle):
    line = handle(encode(request(1, "server/discover")))
    if line is None:                                     # no answer in time
        return "old"
    reply = json.loads(line)
    if "result" in reply or reply["error"]["code"] in ONLY_NEW:
        return "new"
    return "old"

def error_server(code):
    return lambda line: encode(error_message(json.loads(line)["id"], code, "no"))

for name, handle in {"our old server": OldDoor(TOOLS).handle, "our new server": new_only(TOOLS), "both doors": two_doors(TOOLS),
                     "a silent server": lambda line: None, "speaks a later version": error_server(-32022)}.items():
    print(f"{name:24}{era_of(handle)}")
</script>
<script type="text/x-python" data-part="check">
assert era_of(lambda line: None) == "old", "Silence means an old server: it waits for its hello."
for _code in (-32600, -32601, -32602, -32000):
    assert era_of(error_server(_code)) == "old", f"The error {_code} says nothing about the new protocol, so treat the server as old. Do not list the old codes, list the new ones."
for _code in ONLY_NEW:
    assert era_of(error_server(_code)) == "new", f"Only a new server knows the error {_code}. Saying hello to it would be wrong."
</script>
<div data-hint>Silence means <code>"old"</code>.</div>
<div data-hint>The code of the error is <code>reply["error"]["code"]</code>. Ask whether it is <code>in ONLY_NEW</code>.</div>
</py-cell>

Remember the answer for each server, or every start pays for the probe. Why `-32601` ("Method not found") and `-32602` count as old: old servers commonly use them for an unknown first message.

### What the SDK does, and what it leaves to you

**Python SDK 2, from its documentation, not run by us.** Both doors, the version check, the new fields and the probe in the client are there. What stays with you:

- **State.** The SDK cannot see your list at the top of the file.
- **Questions.** `ctx.elicit()` works only on an old connection, and fails on a new one. A resolver (`Resolve`) asks in both ways, and the documentation calls it "the API to build on".
- **Several copies.** Each old client still has a session in the memory of one process. With more than one, its requests must always reach the same one, or it gets 404. The setting `stateless_http=True` ends that. The price: on the old door the server can no longer ask the user, and notifications are dropped without an error.
- **Names.** `FastMCP` becomes `MCPServer`, imported with `from mcp.server import MCPServer`. Settings such as `stateless_http` move from the constructor to the start of the server.

### When may the old door close?

Count hellos. Write one log line per `initialize`, with `clientInfo`: it names the program and its version. Then you know whom to ask. For an internal server, close the door when the count has been zero for some weeks. For a public one, announce a date first.

What does an old client see afterwards? An error, and nothing else. The specification says a server that speaks only new versions "**SHOULD** name the protocol versions it supports in any error it returns to an `initialize` request". Our `new_only` does.

### Trade-offs

| Plan | Good | Price |
|---|---|---|
| Stay old | No work today | New-only clients fail. Every fix is written for a past version |
| New only | One way to test | Old clients fail, on the day you choose |
| Both doors | Nobody notices | Two ways to test, and old sessions still need care |
| A new server beside the old one | Easy to undo | Two addresses, and state that both must reach |

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| `Not initialized` on the first request | A new client, an old server | Look for `initialize` in the log |
| `-32602` on the hello | An old client, a new server | The version in `params`, not in `_meta` |
| Old clients fail only when they want progress | Your router looks for `_meta`, not for the version in it | Send an old request with a `progressToken` |
| Something is done twice | Work before a question in `input_required` | Count the writes for one confirmed call |
| `No module named 'mcp.server.fastmcp'` | A tutorial for SDK 1, installed SDK 2 | Print the installed version |
| Users see each other's data | A list at the top of the file | Call as two users |

### In production

- **Test both doors with the same cases**: list the tools, one good call, one refused call.
- **Pin the SDK**, and make the step from 1 to 2 its own change, with nothing else in it.
- **Use the old revision as a document.** Its pages stay online under their date, so you can read what an old client expects.
- **Date your own instructions.** Write the protocol revision at the top of your internal guides.

### Harder exercises

1. Let `OldDoor` also accept 2025-11-25: it answers with the client's version if it knows it, otherwise with its own newest one.
2. Add a sign for state at the top of a file. How many honest programs does it accuse?
3. Give `two_doors` a counter for each door and each client name. What do you print once a day?

### Interview questions

**You own an MCP server from 2025 with real users. How do you move it?**
State first: handles in the arguments, live on the old protocol. Then a second door that answers requests with a version in `_meta`, with the same tools behind it. Then count old hellos and close that door when nobody uses it. With an official SDK the doors come with the upgrade, the state does not.

**How do you recognise a modern request?**
By the protocol version in its `_meta`, for each message. Not by `_meta` alone, and not by what the connection said earlier.

**Why did the protocol give up sessions?**
So that any copy can answer any request. No sticky routing, no loss at a restart. The state did not vanish: it is stored under an id that travels in the arguments.

## Summary note

<summary-note></summary-note>

<figure class="hand-note">
<svg viewBox="0 0 470 122" role="img" aria-label="The checker sees words. It does not see where the state lives. Ask that yourself.">
  <text x="10" y="32" font-size="20">a checker sees words</text>
  <text x="10" y="66" font-size="20">it does not see:</text>
  <text x="164" y="66" font-size="19">notes = []</text>
  <path class="ink no" d="M160 74 Q206 81 254 73"/>
  <text x="10" y="106" font-size="20">ask: where does this code remember?</text>
  <path class="ink hl" d="M50 114 Q190 121 326 113"/>
</svg>
</figure>

## Recall

<recall-set>
<recall-q id="r1">

Name the three steps of the migration, in an order in which each can go live alone.

<div slot="answer">

State into a handle that travels in the arguments. A second door for requests with a version in `_meta`. Close the old door when nobody says hello any more.

</div>
</recall-q>
<recall-q id="r2">

Your server speaks both. A message arrives. How do you choose the door?

<div slot="answer">

If `_meta` holds the protocol version, it is modern. Everything else goes to the old door. `_meta` alone is not enough, because old requests can carry a progress token there.

</div>
</recall-q>
<recall-q id="r3">

A tutorial shows only new words. Why can it still be wrong for you?

<div slot="answer">

It may keep state in the process, such as a list at the top of the file. With two copies notes get lost, and with one process users see each other's notes. No word and no message shows that.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="mcp-changelog-2026-07-28,mcp-versioning-2026-07-28,mcp-python-sdk-migration,mcp-spec-2026-07-28"></res-list>
