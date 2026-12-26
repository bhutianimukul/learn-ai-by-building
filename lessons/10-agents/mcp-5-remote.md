---
id: 10-agents/mcp-5-remote
title: MCP 5: a remote server
build: The HTTP side of an MCP server. You write the request a client sends, the comparison of headers and body, and the sign-in that starts from a refusal. Then you run several copies and find out what they must share.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["json-schema", "tool-calling-basics"]
widget: mcp-5-remote
sources:
  - MCP specification 2026-07-28, Streamable HTTP | https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http | 2026-07-28
  - MCP specification 2026-07-28, authorization | https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization | 2026-07-28
  - MCP specification 2026-07-28, authorization server discovery | https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/authorization-server-discovery | 2026-07-28
  - RFC 9728, OAuth 2.0 Protected Resource Metadata | https://www.rfc-editor.org/rfc/rfc9728 | 2025-04
  - MCP Python SDK, Deploy and scale | https://py.sdk.modelcontextprotocol.io/run/deploy/ | opened 2026-12-26
  - MCP Python SDK, Authorization | https://py.sdk.modelcontextprotocol.io/run/authorization/ | opened 2026-12-26
  - Claude Code, Connect Claude Code to tools via MCP | https://code.claude.com/docs/en/mcp | opened 2026-12-26
  - OpenAI, Codex, Model Context Protocol | https://learn.chatgpt.com/docs/extend/mcp?surface=cli | opened 2026-12-26
---

Until now each user started their own copy of your server. A remote server runs once, at an address, and everybody calls it. The [[MCP|mcp]] messages stay the same. What is new is everything around them: headers, a login, and more than one copy running at a time.

### What runs on this page

- **A toy server: runs in the cells.** An HTTP request is a small dictionary here, and nothing is sent over a network. The header names, status codes and error codes are those of the specification, revision 2026-07-28.
- **SDK code and commands: shown, not run.** Each block says where it comes from. We deployed nothing.
- **No real login.** Tokens are names in a table, and the step where a person agrees in a browser is left out. Deploys and people are made up.

## Predict

Your deploy desk works for you as a local server. Forty colleagues want it, so you put the same program behind `https://desk.example/mcp`. The functions are unchanged and all tests pass.

<predict-q id="p-new" kind="choice">

Which protection did you have before, without writing any code, and have no longer?

- The check of the arguments against the schema
- <span data-correct>Only the person who started the server could call it</span>
- The model asks before it uses a tool

<div slot="reveal">

**Only its owner could call it.** A local server talks to the one program that started it, through two pipes. An address is open to everyone who can reach it. The server must now find out who is calling, for every single request.

</div>
</predict-q>

## Play

The server has two tools: `last_deploy` reads, `restart_service` acts. Calling `restart_service` needs the permission `deploys:restart`, and every other request needs `deploys:read`. You decide what arrives at its door.

1. Send the first request. It has no token. Read the answer: what does it tell the client to do next?
2. Choose the token **Ana** and send again. Then ask for `restart_service`. The number changes from 401 to 403. What is the difference?
3. Choose **boss**, put `restart_service` in the body and `last_deploy` in the header. Who could be fooled by that?

<mcp-gate id="gate"></mcp-gate>

The player shows the checks for your last request, in order. It stops once to ask you something.

<flow-player flow="mcp-front-door" input-from="#gate" title="One request at the front door"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 236" role="img" aria-label="The checks at the door, in order: which web page, 403. Who are you, 401. Do header and body agree, 400. Are you allowed, 403. Then the tool runs, 200.">
  <text x="14" y="28" font-size="20">at the door</text>
  <path class="ink hl" d="M12 36 Q58 42 106 35"/>
  <text x="14" y="72" font-size="17">which web page?</text> <text x="232" y="72" font-size="18">403</text>
  <text x="14" y="104" font-size="17">who are you?</text> <text x="232" y="104" font-size="18">401</text>
  <text x="14" y="136" font-size="17">header = body?</text> <text x="232" y="136" font-size="18">400</text>
  <text x="14" y="168" font-size="17">allowed to do this?</text> <text x="232" y="168" font-size="18">403</text>
  <text x="14" y="206" font-size="19">run the tool</text> <text x="232" y="206" font-size="19">200</text>
  <path class="ink" d="M10 180 L282 180"/>
  <text x="14" y="228" font-size="14" class="soft">no yes from before is remembered</text>
</svg>
</figure>

The transport is called **[[Streamable HTTP|streamable-http]]**. Its core is small: one address, and every message is its own `POST`. The answer is one JSON object, or a stream of events when the server wants to report progress first.

In the current revision there is **no session**. No greeting comes first and no session id ties two requests together. Each request brings its version, its method and its token. It is the difference between a phone call and a stack of letters: any clerk can open any letter. That comparison stops where a tool needs two letters to finish one job. You will see that in experiment 2.

The order of the checks in the drawing is our own choice for the toy server. The specification does not fix one. The Python SDK, for example, checks the host and the web page before everything else.

**Who may call?** The specification uses OAuth, the login standard behind most "Sign in with …" buttons. Three parties:

| Party | Here | What it does |
|---|---|---|
| Client | Your agent | Gets a token, and sends it with every request |
| [[Authorization server|authorization-server]] | `login.example` | Shows the login page, and issues tokens |
| Resource server | Your [[MCP server|mcp-server]] | Checks the token. It never sees a password |

A [[bearer token|bearer-token]] works like a cinema ticket: whoever holds it gets in. So it goes only over HTTPS, only in the `Authorization` header, and never into an address, because addresses end up in logs.

<predict-q id="p-401" kind="choice">

An agent calls your server for the first time and has never heard of `login.example`. How can it find the login page?

- The user must type the address into the settings
- <span data-correct>The refusal itself says where to look</span>
- The agent tries well-known login services

<div slot="reveal">

**The refusal says it.** The 401 carries a header `WWW-Authenticate` with an address on your own server. The page there names the authorization server. In step 3 you write the client that follows this trail.

</div>
</predict-q>

## Code along

Three steps. Each cell has gaps marked `____`. Already loaded: `request(id, method, params)` from [MCP 2](#/l/10-agents/mcp-2-messages-by-hand), which writes a complete message, and `front_door(http)`, the finished toy server.

### Step 1: from a message to a POST

The body is the message, unchanged. Three facts are repeated as headers, so that a machine in front of your server can count or route requests without reading the body:

- `MCP-Protocol-Version`: the version in the message's `_meta`, here `2026-07-28`
- `Mcp-Method`: the method, for every request
- `Mcp-Name`: the tool, prompt or address, only for `tools/call`, `prompts/get` and `resources/read`

`NAMED` holds those three methods, each with the field that has the name: `{"tools/call": "name", "prompts/get": "name", "resources/read": "uri"}`.

<py-cell id="s1-post" title="Step 1 · write the request" uses="mcp_messages,mcp_remote">
<script type="text/x-python" data-part="starter">
import json

def post(message, token=None):
    method, params = message["method"], message["params"]
    headers = {"Content-Type": "application/json",
               "Accept": "application/json, text/event-stream",        # the client must accept both kinds of answer
               "MCP-Protocol-Version": params["_meta"][VERSION_KEY],
               "Mcp-Method": ____}
    if method in NAMED:
        headers["Mcp-Name"] = ____                                     # NAMED[method] is the name of the field
    if token:
        headers["Authorization"] = ____                                # the word Bearer, a space, the token
    return {"method": "POST", "headers": headers, "body": json.dumps(message)}

http = post(request(1, "tools/call", {"name": "last_deploy", "arguments": {"service": "checkout"}}), token="ana")
for name, value in http["headers"].items():
    print(f"{name}: {value}")
print(front_door(http)["status"], front_door(http)["body"])
</script>
<script type="text/x-python" data-part="solution">
import json

def post(message, token=None):
    method, params = message["method"], message["params"]
    headers = {"Content-Type": "application/json",
               "Accept": "application/json, text/event-stream",        # the client must accept both kinds of answer
               "MCP-Protocol-Version": params["_meta"][VERSION_KEY],
               "Mcp-Method": method}
    if method in NAMED:
        headers["Mcp-Name"] = params[NAMED[method]]                    # NAMED[method] is the name of the field
    if token:
        headers["Authorization"] = f"Bearer {token}"                   # the word Bearer, a space, the token
    return {"method": "POST", "headers": headers, "body": json.dumps(message)}

http = post(request(1, "tools/call", {"name": "last_deploy", "arguments": {"service": "checkout"}}), token="ana")
for name, value in http["headers"].items():
    print(f"{name}: {value}")
print(front_door(http)["status"], front_door(http)["body"])
</script>
<script type="text/x-python" data-part="check">
_call = request(1, "tools/call", {"name": "last_deploy", "arguments": {"service": "checkout"}})
_h = post(_call, "ana")["headers"]
assert _h.get("Mcp-Method") == "tools/call", f"Mcp-Method repeats the method of the message: tools/call. Yours is {_h.get('Mcp-Method')!r}."
assert _h.get("Mcp-Name") == "last_deploy", f"Mcp-Name should be the tool's name, last_deploy. Yours is {_h.get('Mcp-Name')!r}. NAMED[method] gives the field, so look it up: params[NAMED[method]]."
assert _h.get("Authorization") == "Bearer ana", f"The header should read 'Bearer ana'. Yours is {_h.get('Authorization')!r}."
try:
    _r = post(request(2, "resources/read", {"uri": "runbook://checkout"}))["headers"]
except KeyError as e:
    raise AssertionError(f"KeyError {e}: resources/read has its name in the field uri, not in name. NAMED[method] knows the field: params[NAMED[method]].")
assert _r.get("Mcp-Name") == "runbook://checkout", f"For resources/read the name is in the field uri. Yours is {_r.get('Mcp-Name')!r}. Do not write params['name'] for every method."
assert "Authorization" not in _r, "Without a token there should be no Authorization header."
assert "Mcp-Name" not in post(request(3, "tools/list"))["headers"], "tools/list has no name, so it sends no Mcp-Name."
assert front_door(post(_call, "ana"))["status"] == 200, "The toy server should accept this request."
</script>
<div data-hint><code>params[NAMED[method]]</code>: for <code>tools/call</code> this is <code>params["name"]</code>, for <code>resources/read</code> it is <code>params["uri"]</code>.</div>
<div data-hint>The last gap is <code>f"Bearer {token}"</code>.</div>
</py-cell>

### Step 2: the server does not trust the copy

The same fact now stands in two places, so the two can disagree. The specification says that a server **must** refuse such a request, with status 400 and the error code `-32020`, `HeaderMismatch`. Write the comparison. Header names ignore upper and lower case, so `headers` comes to you with lower-case names. A missing header counts as a mismatch.

<py-cell id="s2-compare" title="Step 2 · header against body" uses="mcp_messages,mcp_remote">
<script type="text/x-python" data-part="starter">
def mismatch(headers, message):
    """A sentence when something is missing or different, else None."""
    method, params = message["method"], message["params"]
    wanted = {"mcp-protocol-version": params["_meta"][VERSION_KEY],
              "mcp-method": method}
    if ____:                                               # only three methods carry a name
        wanted["mcp-name"] = params[NAMED[method]]
    for name, value in wanted.items():
        if ____:                                           # missing or different
            return f"Header mismatch: {name} is {headers.get(name)!r} and the body says {value!r}"
    return None

honest = post(request(1, "tools/call", {"name": "restart_service", "arguments": {"service": "billing"}}), "boss")
twisted = {**honest, "headers": {**honest["headers"], "Mcp-Name": "last_deploy"}}
for http in (twisted, honest):
    reply = front_door(http, compare=mismatch)
    print(reply["status"], reply["body"])
</script>
<script type="text/x-python" data-part="solution">
def mismatch(headers, message):
    """A sentence when something is missing or different, else None."""
    method, params = message["method"], message["params"]
    wanted = {"mcp-protocol-version": params["_meta"][VERSION_KEY],
              "mcp-method": method}
    if method in NAMED:                                    # only three methods carry a name
        wanted["mcp-name"] = params[NAMED[method]]
    for name, value in wanted.items():
        if headers.get(name) != value:                     # missing or different
            return f"Header mismatch: {name} is {headers.get(name)!r} and the body says {value!r}"
    return None

honest = post(request(1, "tools/call", {"name": "restart_service", "arguments": {"service": "billing"}}), "boss")
twisted = {**honest, "headers": {**honest["headers"], "Mcp-Name": "last_deploy"}}
for http in (twisted, honest):
    reply = front_door(http, compare=mismatch)
    print(reply["status"], reply["body"])
</script>
<script type="text/x-python" data-part="check">
_m = request(1, "tools/call", {"name": "last_deploy", "arguments": {}})
_good = low(post(_m)["headers"])
_without = lambda name: {k: v for k, v in _good.items() if k != name}
def _run(headers, message=_m):
    try:
        return mismatch(headers, message)
    except KeyError as e:
        raise AssertionError(f"KeyError {e}: a header can be missing, and tools/list has no name. Use headers.get(name), and ask for a name only when the method is in NAMED.")
assert _run(_good) is None, f"Header and body agree here, so return None. You returned {_run(_good)!r}."
assert _run({**_good, "mcp-name": "restart_service"}), "The header says restart_service and the body says last_deploy. This must be refused."
for _name in ("mcp-name", "mcp-method", "mcp-protocol-version"):
    assert _run(_without(_name)), f"The header {_name} is missing, and you let the request pass. Then anybody avoids the check by leaving the header out. headers.get(name) gives None, which differs from the value."
assert _run({**_good, "mcp-name": "LAST_DEPLOY"}), "Names of headers ignore upper and lower case. Their values do not: LAST_DEPLOY is another tool."
_list = request(2, "tools/list")
assert _run(low(post(_list)["headers"]), _list) is None, "tools/list has no Mcp-Name, and that is right. Ask for it only when method in NAMED."
</script>
<div data-hint>The first gap is <code>method in NAMED</code>.</div>
<div data-hint><code>headers.get(name) != value</code> catches both cases, because a missing header gives <code>None</code>.</div>
</py-cell>

### Step 3: from a refusal to a token

Now you are the client. The server answered 401. Its header, shortened, looks like this:

```http
WWW-Authenticate: Bearer scope="deploys:read", resource_metadata="https://desk.example/.well-known/…"
```

Follow the trail: read the page behind `resource_metadata`, find the authorization server on it, and ask that one for a token. Tell it two things: **which server** the token is for, and which [[scope|oauth-scope]], meaning which permission, you need.

`field(header, name)` reads one quoted value from the header. `web.get(url)` loads a page. `web.log_in(server, resource, scope)` stands for the login: the browser, the person who agrees, and the exchange of a one-time code for a token.

<py-cell id="s3-sign-in" title="Step 3 · follow the 401" uses="mcp_messages,mcp_remote">
<script type="text/x-python" data-part="starter">
def sign_in(refusal, url, web):
    header = refusal["headers"]["WWW-Authenticate"]
    page = web.get(____)                                          # the address from the header
    if ____:                                                      # the page describes some other server
        raise ValueError(f"this page is about {page['resource']}, not {url}")
    server = page["authorization_servers"][0]
    return web.log_in(server, resource=____, scope=field(header, "scope"))

message = request(1, "tools/call", {"name": "last_deploy", "arguments": {"service": "checkout"}})
web = Web()
first = front_door(post(message))
print(first["status"], first["headers"]["WWW-Authenticate"])
token = sign_in(first, URL, web)
print("visited:", web.visited)
print("token:  ", TOKENS[token])
print(front_door(post(message, token))["status"])
</script>
<script type="text/x-python" data-part="solution">
def sign_in(refusal, url, web):
    header = refusal["headers"]["WWW-Authenticate"]
    page = web.get(field(header, "resource_metadata"))            # the address from the header
    if page["resource"] != url:                                   # the page describes some other server
        raise ValueError(f"this page is about {page['resource']}, not {url}")
    server = page["authorization_servers"][0]
    return web.log_in(server, resource=url, scope=field(header, "scope"))

message = request(1, "tools/call", {"name": "last_deploy", "arguments": {"service": "checkout"}})
web = Web()
first = front_door(post(message))
print(first["status"], first["headers"]["WWW-Authenticate"])
token = sign_in(first, URL, web)
print("visited:", web.visited)
print("token:  ", TOKENS[token])
print(front_door(post(message, token))["status"])
</script>
<script type="text/x-python" data-part="check">
_m = request(1, "tools/call", {"name": "last_deploy", "arguments": {"service": "checkout"}})
_web = Web()
try:
    _t = sign_in(front_door(post(_m)), URL, _web)
except KeyError as e:
    raise AssertionError(f"There is no page at {e}. The address stands in the header: field(header, 'resource_metadata').")
except ValueError as e:
    raise AssertionError(f"This page is about the right server, and you refused it: {e}. The test should be true when the two differ: page['resource'] != url.")
assert _web.visited == [METADATA_URL, LOGIN], f"The client should visit the metadata page and then the login. It visited {_web.visited}."
assert TOKENS[_t]["aud"] == URL, f"The token was issued for {TOKENS[_t]['aud']}, so your server refuses it. The resource is the address you want to call: url."
assert front_door(post(_m, _t))["status"] == 200, "With the new token the call should work."
try:
    sign_in(front_door(post(_m)), URL, Web(resource="https://bank.example/mcp"))
except ValueError:
    pass
else:
    raise AssertionError("This page says that it describes bank.example, and you went on to log in. Compare page['resource'] with url before you use anything else on the page.")
</script>
<div data-hint><code>field(header, "resource_metadata")</code> is the address of the page. A <code>KeyError</code> with an address in it means that there is no page at that address.</div>
<div data-hint>The test is <code>page["resource"] != url</code>, and the token is for <code>url</code>.</div>
</py-cell>

<figure class="hand-note">
<svg viewBox="0 0 470 210" role="img" aria-label="The trail of a login. Call without a token gives 401 with an address. The page at that address names the login server. The login gives a token for this server only. The same call with the token gives 200.">
  <text x="12" y="30" font-size="18">call, no token</text> <path class="ink" d="M140 24 L184 24 M173 17 L186 24 L173 31"/> <text x="198" y="30" font-size="18">401 + an address</text>
  <text x="12" y="72" font-size="18">read that page</text> <path class="ink" d="M140 66 L184 66 M173 59 L186 66 L173 73"/> <text x="198" y="72" font-size="18">the name of the login server</text>
  <text x="12" y="114" font-size="18">log in there</text> <path class="ink" d="M140 108 L184 108 M173 101 L186 108 L173 115"/> <text x="198" y="114" font-size="18">a token, for THIS server only</text>
  <path class="ink hl" d="M196 122 Q300 130 420 121"/>
  <text x="12" y="156" font-size="18">same call again</text> <path class="ink" d="M140 150 L184 150 M173 143 L186 150 L173 157"/> <text x="198" y="156" font-size="18">200</text>
  <text x="12" y="196" font-size="15" class="soft">nobody typed the login address into the agent</text>
</svg>
</figure>

The comparison in the middle is no formality. RFC 9728, the standard for this page, says that if the two values differ, the data "MUST NOT be used". Without it, a bad server could send your agent to fetch a token meant for somebody else. What the server checks in the token is step 3 of [MCP 7](#/l/10-agents/mcp-7-security).

## Break it

<break-it id="b1">

**Experiment 1: a deploy freeze.** It is Friday evening and nobody may restart anything. Your company has a gateway, a machine that all requests pass through. It gets a rule: refuse every request whose header `Mcp-Name` is `restart_service`. The server behind it was written by somebody who skipped step 2. A caller with the right to restart sends this: `restart_service` in the body, `last_deploy` in the header.

<predict-q id="b1-p" kind="choice">

What happens without the comparison in the server?

- The gateway refuses the request
- The server answers with the last deploy, as the header says
- <span data-correct>The service is restarted during the freeze</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · two readers, two truths" uses="mcp_messages,mcp_remote">
<script type="text/x-python" data-part="starter">
def gateway(http):
    if low(http["headers"]).get("mcp-name") == "restart_service":
        return answer(403, "deploy freeze")

def send(http, compare):
    RESTARTED.clear()
    reply = gateway(http) or front_door(http, compare)
    return reply["status"], "restarted: " + str(RESTARTED)

honest = post(request(1, "tools/call", {"name": "restart_service", "arguments": {"service": "checkout"}}), "boss")
twisted = {**honest, "headers": {**honest["headers"], "Mcp-Name": "last_deploy"}}
print("honest header,  no comparison  ", *send(honest, None))
print("twisted header, no comparison  ", *send(twisted, None))
print("twisted header, with comparison", *send(twisted, mismatch))
</script>
</py-cell>

<div slot="why">

**`checkout` is restarted.** The gateway decided on the header, and the server acted on the body. With the comparison the same request gets 400, and nothing is restarted.

This is a well-known kind of hole: two programs read the same request and understand different things. The specification gives this very reason for its rule. It also says what a gateway should do: trust these headers only when the version header names a revision that makes servers compare.

The gateway's rule is still useful. It is a second lock. The first one is the scope check in the server.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: four copies.** Before a restart, your server now asks the user: "Restart checkout?" The question goes back as the answer to the first request, together with a piece of text called `requestState`. It is an ordinary result, with status 200. The client sends it back with the user's yes. The server signs that text with a secret key, so that nobody can change it. You run four copies, and each one makes up its own key when it starts. Any copy may get any request.

<predict-q id="b2-p" kind="number" answer="4" accept="4|four">

There are 4 × 4 = 16 ways to send the first and the second request to a copy. In how many of them does the restart work?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the second letter" uses="mcp_messages,mcp_remote">
<script type="text/x-python" data-part="starter">
import os

def working_pairs(copies):
    count = 0
    for first in copies:
        state = first.ask("checkout")                    # signed by the copy that got the first request
        for second in copies:
            count += second.finish("checkout", state)    # checked by the copy that got the second
    return count

print("own keys:  ", working_pairs([Copy(os.urandom(32)) for _ in range(4)]), "of 16")
shared = os.urandom(32)
print("shared key:", working_pairs([Copy(shared) for _ in range(4)]), "of 16")
</script>
</py-cell>

<div slot="why">

**4 of 16.** Only the copy that signed the text can check it, so it works when both requests reach the same copy. If the requests are spread at random, that is one confirmation in four. With one shared key it is 16 of 16.

With a single copy, on your laptop and in your tests, it works every time. With two copies it fails half the time, and users report that "it works when I try again". The SDK's documentation describes exactly this failure: by default the Python SDK makes a random key when the server object is built. The repair there is one key for all copies, given at the start, **and** the same server name, because the name is part of what is signed.

No session does not mean no state. It means that the state travels with the request, so every copy must be able to read it.

</div>
</break-it>

## In real models

What we expect to last:

- **Every request proves itself.** Version, method, token, each time.
- **A fact that stands in two places must be compared** by the one who acts on it.
- **The login is somebody else's program.** Your server checks tokens and issues none.
- **What two requests share must be readable by every copy.**

<right-now checked="2026-12-26">

**Versions and commands today.** Read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

Connect a remote server. Copied from the documentation's patterns, with our example address, not run:

```bash
claude mcp add --transport http desk https://desk.example/mcp
claude mcp login desk

codex mcp add desk --url https://desk.example/mcp
codex mcp login desk
```

**Is this tutorial old?** Streamable HTTP appeared in revision 2025-03-26. Three things changed in 2026-07-28:

| Older text says | Now |
|---|---|
| The server gives an `Mcp-Session-Id` | No sessions. A new server ignores that header |
| Open a `GET` stream to hear from the server | `GET` and `DELETE` get 405. The client asks with `subscriptions/listen` |
| Continue a broken stream with `Last-Event-ID` | Not possible. Send the request again, if that is safe |

A still older transport, "HTTP+SSE" from revision 2024-11-05, is deprecated.

Sources: [Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) · [Claude Code](https://code.claude.com/docs/en/mcp) · [Codex](https://learn.chatgpt.com/docs/extend/mcp?surface=cli)

</right-now>

**What to do with this as an engineer**

1. Stay local as long as you can. Go remote when others need it, or when the data lives on a server anyway.
2. Let the SDK write the headers, the comparison and the 401. You supply the check of the token.
3. Take the login from an identity provider that your company already has.
4. Run two copies in your test environment from the first day. One copy hides experiment 2.

## Go deeper

### The server, for the SDK

**SDK, combined by us from two pages of its documentation, not run.** The functions of MCP 3 stay as they are. Only the frame changes.

```python
import os

from pydantic import AnyHttpUrl

from mcp.server import MCPServer
from mcp.server.auth.provider import AccessToken, TokenVerifier
from mcp.server.auth.settings import AuthSettings
from mcp.server.mcpserver import RequestStateSecurity
from mcp.server.transport_security import TransportSecuritySettings


class OurVerifier(TokenVerifier):
    async def verify_token(self, token: str) -> AccessToken | None:
        ...   # check the signature, or ask the authorization server. None means 401


mcp = MCPServer(
    "Deploy desk",
    token_verifier=OurVerifier(),
    auth=AuthSettings(
        issuer_url=AnyHttpUrl("https://login.example"),
        resource_server_url=AnyHttpUrl("https://desk.example/mcp"),
        required_scopes=["deploys:read"],
        validate_token_resource=True,
    ),
    request_state_security=RequestStateSecurity(keys=[os.environ["DESK_STATE_KEY"]]),
)

app = mcp.streamable_http_app(
    transport_security=TransportSecuritySettings(allowed_hosts=["desk.example", "desk.example:*"])
)
```

Start it with `uvicorn server:app --workers 4`. Four details that are easy to miss:

- `validate_token_resource=True` compares the token's [[audience|token-audience]] with your address. The documentation says that without it the check is off, with a warning. Leave it off only if your login service uses its own names for services, and then compare in the verifier.
- `required_scopes` holds for **every** request. A stricter scope for one tool is your job: read the token inside the tool with `get_access_token()`.
- `allowed_hosts` must name your public address. Without this setting the app accepts only `localhost`, and answers everything else with **421** `Invalid Host header`. The documentation: "A freshly deployed server that refuses every connection is a Host allowlist until proven otherwise."
- The key needs at least 32 bytes and comes from the environment. The packaging itself is no special topic of MCP: [a containerised API](#/l/12-production/a-containerised-api) covers it.

### Why a web page is a danger to a server on your laptop

You run the server on `localhost`, without a login, because only you can reach it. Then you open a web page. Its script may not simply read answers from `localhost`: the browser prevents that for a foreign site. But the owner of `evil.example` controls the address behind that name. After the page is loaded, they change it to `127.0.0.1`. For your browser it is still the same site, and the script now talks to your server. This is **[[DNS rebinding|dns-rebinding]]**.

The defence is one header. A browser writes into `Origin` which site a script came from, and a script cannot change it. So the specification says that servers **must** check `Origin`, answer 403 if it is wrong, and **should** listen on `127.0.0.1` only when they run locally. Programs such as Codex or `curl` normally send no `Origin`, so a missing one is fine. The check protects against web pages, and it is no login.

### Names that do not fit into a header

A header value holds plain ASCII characters. A resource can have the address `notes://café`, and a tool name may hold a line break if somebody is careless or hostile. A line break in a header would start a new header. So the client wraps such values: `=?base64?`, the text in base64 (an encoding that uses only letters, digits, `+`, `/` and `=`), then `?=`.

<py-cell id="d1-header" title="Exercise · a safe header value" uses="mcp_messages,mcp_remote">
<script type="text/x-python" data-part="starter">
import base64

def header_value(text):
    plain = all(____ for c in text)                      # visible ASCII and the space: from 0x20 to 0x7E
    looks_wrapped = text.startswith("=?base64?") and text.endswith("?=")
    if plain and text == text.strip() and ____:          # what if a plain name looks as if it were wrapped?
        return text
    return "=?base64?" + base64.b64encode(____).decode() + "?="

for text in ["us-west1", "notes://café", " padded ", "line1\nline2", "=?base64?literal?="]:
    print(f"{text!r:24}", header_value(text))
</script>
<script type="text/x-python" data-part="solution">
import base64

def header_value(text):
    plain = all(0x20 <= ord(c) <= 0x7E for c in text)    # visible ASCII and the space: from 0x20 to 0x7E
    looks_wrapped = text.startswith("=?base64?") and text.endswith("?=")
    if plain and text == text.strip() and not looks_wrapped:
        return text
    return "=?base64?" + base64.b64encode(text.encode()).decode() + "?="

for text in ["us-west1", "notes://café", " padded ", "line1\nline2", "=?base64?literal?="]:
    print(f"{text!r:24}", header_value(text))
</script>
<script type="text/x-python" data-part="check">
assert header_value("us-west1") == "us-west1", "A plain value stays as it is."
assert header_value("Hello, 世界") == "=?base64?SGVsbG8sIOS4lueVjA==?=", f"This is an example from the specification: =?base64?SGVsbG8sIOS4lueVjA==?=. You returned {header_value('Hello, 世界')}."
assert header_value(" padded ") == "=?base64?IHBhZGRlZCA=?=", "Spaces at the ends get lost in a header, so this value must be wrapped."
assert header_value("line1\nline2") == "=?base64?bGluZTEKbGluZTI=?=", "A line break would start a new header. Its number is 10, below 0x20."
assert header_value("=?base64?literal?=") == "=?base64?PT9iYXNlNjQ/bGl0ZXJhbD89?=", "This plain name looks wrapped, and the server would unwrap it into nonsense. Wrap it too: not looks_wrapped."
</script>
<div data-hint><code>ord(c)</code> is the number of a character: <code>0x20 &lt;= ord(c) &lt;= 0x7E</code>. <code>c.isprintable()</code> is true for é as well, so it is not enough.</div>
<div data-hint>The second gap is <code>not looks_wrapped</code>, the third is <code>text.encode()</code>.</div>
</py-cell>

All five values that the check compares are the specification's own examples. The server unwraps a value before it compares. Our toy `front_door` does not, so it would refuse such a request.

### Two shapes of an answer

The client says in `Accept` that it can read both plain JSON and an event stream, and the server chooses. The format of the stream is the one from [Streaming](#/l/8-building/streaming): lines that start with `data:`, and an empty line after each event. A line that starts with a colon is a comment that keeps the connection open. Progress messages come first, then the response, which you know by its `id`.

<py-cell id="d2-read" title="Exercise · read either one" uses="mcp_messages,mcp_remote">
<script type="text/x-python" data-part="starter">
import json

def read_answer(content_type, text, id):
    """Returns (the response, the notifications before it)."""
    if ____:                                                      # it can also be "application/json; charset=utf-8"
        return json.loads(text), []
    notes = []
    for event in text.split("\n\n"):
        data = "\n".join(line[5:].strip() for line in event.split("\n") if line.startswith("data:"))
        if not data:
            continue                                              # only a comment
        message = json.loads(data)
        if ____:                                                  # this one answers our request
            return message, notes
        notes.append(message)
    ____                                                          # the stream ended, and no response came

response, notes = read_answer("text/event-stream", STREAM, id=7)
print("progress:", [n["params"]["progress"] for n in notes])
print("response:", response["result"]["content"])
</script>
<script type="text/x-python" data-part="solution">
import json

def read_answer(content_type, text, id):
    """Returns (the response, the notifications before it)."""
    if content_type.startswith("application/json"):               # it can also be "application/json; charset=utf-8"
        return json.loads(text), []
    notes = []
    for event in text.split("\n\n"):
        data = "\n".join(line[5:].strip() for line in event.split("\n") if line.startswith("data:"))
        if not data:
            continue                                              # only a comment
        message = json.loads(data)
        if message.get("id") == id:                               # this one answers our request
            return message, notes
        notes.append(message)
    raise ConnectionError("the stream ended before the response came")

response, notes = read_answer("text/event-stream", STREAM, id=7)
print("progress:", [n["params"]["progress"] for n in notes])
print("response:", response["result"]["content"])
</script>
<script type="text/x-python" data-part="check">
assert read_answer("application/json; charset=utf-8", '{"id": 1}', 1) == ({"id": 1}, []), "The content type can carry more after a semicolon. Use startswith."
try:
    _r, _n = read_answer("text/event-stream", STREAM, 7)
except KeyError:
    raise AssertionError("A notification has no id. Use message.get('id').")
assert _r["id"] == 7 and len(_n) == 2, f"The stream holds two progress messages and then the response with id 7. You returned {len(_n)} notifications and {_r}."
_cut = STREAM[:STREAM.index('data: {"jsonrpc": "2.0", "id": 7')]
try:
    _got = read_answer("text/event-stream", _cut, 7)
except Exception as e:
    assert not isinstance(e, (NameError, KeyError)), f"Your own error should say what happened. This was {type(e).__name__}: {e}."
else:
    raise AssertionError(f"The connection broke before the response, and you returned {_got!r}. The caller must notice: raise an error.")
</script>
<div data-hint><code>content_type.startswith("application/json")</code>, and <code>message.get("id") == id</code>, because a notification has no id.</div>
<div data-hint>The last gap raises an error, for example <code>raise ConnectionError("…")</code>.</div>
</py-cell>

A broken stream is the hard case. Did the restart happen or not? You cannot know, and you cannot continue the stream. Sending a reading request again is harmless. For a tool that acts, the arguments need a key that lets the server recognise the second attempt, as in [Tool inputs and errors](#/l/10-agents/tool-design-inputs-and-errors). In the other direction it is simpler: when a client closes the stream, the server **must** take that as a cancellation.

### What a load balancer has to know

A load balancer spreads requests over the copies. It has a feature called [[sticky sessions|sticky-session]]: it sends the same client to the same copy each time. Do you need it? From the SDK's documentation:

| The client speaks | Session | The load balancer |
|---|---|---|
| 2026-07-28 | None | Nothing to do. Any copy answers any request |
| 2025-11-25 or older | In the memory of one copy | Sticky, or a request that lands elsewhere gets 404 `Session not found` |
| 2025-11-25 or older, with `stateless_http=True` | None | Nothing to do. The server can no longer ask the client something in the middle of a call |

So you find out which clients you have before you decide. The version header in your logs tells you.

<figure class="hand-note">
<svg viewBox="0 0 470 130" role="img" aria-label="An old client has its session in one copy, so always send it to the same copy. A new client brings everything along, so any copy will do, if all copies share the key.">
  <text x="12" y="34" font-size="18">old client</text>
  <text x="130" y="34" font-size="17">its session lives in one copy</text>
  <text x="372" y="34" font-size="18">same copy</text>
  <text x="12" y="76" font-size="18">new client</text>
  <text x="130" y="76" font-size="17">it brings everything along</text>
  <text x="372" y="76" font-size="18">any copy</text>
  <path class="ink hl" d="M370 84 Q408 91 446 83"/>
  <text x="12" y="118" font-size="15" class="soft">any copy, if all of them share the key</text>
</svg>
</figure>

A stream also needs care on the way. A proxy that collects the answer before it passes it on turns progress into silence. The specification recommends that the server sends `X-Accel-Buffering: no`. If the proxy ends the encryption, the app must also be told that the outside address is `https`, or its redirects point to `http`. With uvicorn that is `--proxy-headers` together with `--forwarded-allow-ips`.

### The parts of the login that we left out

`web.log_in` hides four things. A library does them, and you should know their names when a login fails:

1. **Finding the endpoints.** The client loads another well-known page, this time from the authorization server.
2. **Registering the client.** The server must know who is asking. The specification prefers a *Client ID Metadata Document*: the client's id is an address where its description can be read. The older *Dynamic Client Registration* is deprecated and still allowed.
3. **PKCE.** The client makes up a secret, sends only its hash with the first step, and shows the secret itself when it exchanges the code. A stolen code is useless without it.
4. **The issuer.** The answer should name the server that gave it (`iss`). The client compares it with the one it chose, so that one login server cannot pass for another.

A token for more rights later works the same way: 403 with `insufficient_scope` names the missing scope, and the client asks for the old scopes plus the new one. [MCP 7](#/l/10-agents/mcp-7-security) builds that.

### Trade-offs

| Choice | You get | You pay |
|---|---|---|
| Local | No login, no network, the user's own files | Everybody installs and updates it |
| Remote | One version for all, one place for secrets and logs | Login, uptime, and a target for attackers |
| Plain JSON answers | Simple to run behind any proxy | No progress during a call |
| Stream answers | Progress, and cancelling by closing | Proxies and time limits need care |
| A fixed token in a header | Works in five minutes | One key for all: no names in the log, and hard to take back |

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| 421 for every request | The public name is not in `allowed_hosts` | The server's log names the host |
| 401 with a fresh token | The token was issued for another address, for example without `/mcp` | Compare `aud` with the address the client calls |
| The login starts again and again | 401 where 403 is meant | A good token with too few rights must get 403 |
| 400 with `-32020` | A proxy changed or removed a header, or the client is wrong | Compare headers at the client and at the server |
| A confirmation fails sometimes | Each copy has its own key, or its own name | Run one copy. If the failure is gone, this is it |
| `Session not found`, sometimes | Old clients without sticky sessions | Look at the version header |
| Progress arrives all at once at the end | A proxy collects the stream | Call the server without the proxy |
| 413 | The request is larger than the SDK's limit, 4 MiB by default | Send an address of the file, not the file |

### In production

- **Log who, what and how it ended**: the user from the token, `Mcp-Method`, `Mcp-Name`, status, time. Never the token.
- **Limit by user, not by address.** An office shares one address. [A rate limit](#/l/12-production/rate-limits-and-timeouts) per user needs the token's owner, so it comes after the login check.
- **Your server holds the keys to the systems behind it.** Ask those systems with its own token, never with the user's.
- **A new version reaches everybody at once.** The interface check of [MCP 4](#/l/10-agents/mcp-4-inspect-and-connect) belongs before each release.
- **Keep the state key as you keep a password**, and plan its change: the SDK takes a list of keys, signs with the first and accepts all of them.

### Harder exercises

1. Give `front_door` the unwrapping of `Mcp-Name`. Then write a request that your version accepts and the old one refuses.
2. Write a gateway that is safe even in front of a server that does not compare. What must it read, and what does that cost?
3. Change `Copy` so that the signed text also holds the user's name and an end time. Which two attacks does that stop?
4. Rotate the key: four copies, a new key, and no failed confirmation in between. In what order do you roll out?
5. A client sends no `Origin`, a valid token and the tool `restart_service`. The user never saw a question. Which of the checks on this page could have helped, and which rule belongs in the client?

### Interview questions

**What changes when a stdio server becomes a remote one?**
The functions and messages stay. New are the question who is calling, the check of `Origin` and host, header comparison, several copies, and all that belongs to a public service. The owner's process was the login before.

**Why does the protocol repeat fields as headers, and what is the risk?**
Gateways can route, count and refuse without reading the body. The risk is that header and body disagree, and two programs act on different facts. So the server must refuse a mismatch.

**Explain 401 and 403 for an MCP server.**
401: no token, or one that is not good here. The client should log in. The header says where. 403: the token is good and does not allow this. The header names the missing scope. A wrong `Origin` also gets 403, without that header.

**The protocol has no sessions. Can you run ten copies without further thought?**
Not if a tool asks the user something. The state that travels with the request must be readable by all copies, so they share the key and the name. Older clients still have sessions and need sticky routing or the stateless setting.

**How does an agent find the login page of a server it has never seen?**
401, then the address in `WWW-Authenticate`, then the page there, which names the authorization server. The client checks that the page describes the server it called, and asks for a token for exactly that server.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="401: log in. 403: good token, not enough rights">

Your server answers 401 to one client and 403 to another. What does each one do next?

<div slot="answer">

401: get a token. The header `WWW-Authenticate` has the address of the page that names the login server. 403 with `insufficient_scope`: the token is good, and the client asks for the missing scope.

</div>
</recall-q>
<recall-q id="r2">

The header says `last_deploy` and the body says `restart_service`. What must the server do, and why?

<div slot="answer">

Refuse with 400 and `-32020`. A gateway may have decided on the header. If the server then acts on the body, the gateway's rule is worth nothing.

</div>
</recall-q>
<recall-q id="r3">

A tool that asks for a confirmation works on your laptop and fails in 3 of 4 cases in production. What is the reason?

<div slot="answer">

Four copies, each with its own signing key. The second request reaches a copy that cannot check the text of the first. Give all copies the same key and the same server name.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="mcp-streamable-http-2026-07-28,mcp-authorization-2026-07-28,mcp-python-sdk-deploy,mcp-python-sdk-authorization,rfc-9728"></res-list>
