---
id: 12-production/a-model-gateway
title: Survive 3: a model gateway
build: One internal endpoint in front of two vendors. It checks the caller's key, picks a model, holds money, calls the vendor with its own key, and writes one log line for every request.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["api-key-safety", "api-request"]
widget: a-model-gateway
sources:
  - LiteLLM, Virtual keys | https://docs.litellm.ai/docs/proxy/virtual_keys | opened 2026-12-26
  - LiteLLM, Logging | https://docs.litellm.ai/docs/proxy/logging | opened 2026-12-26
  - LiteLLM, Router and load balancing | https://docs.litellm.ai/docs/routing | opened 2026-12-26
  - LiteLLM, Dynamic rate limits | https://docs.litellm.ai/docs/proxy/dynamic_rate_limit | opened 2026-12-26
  - LiteLLM, Benchmarks | https://docs.litellm.ai/docs/benchmarks | opened 2026-12-26
  - LiteLLM, Security update of March 2026 | https://docs.litellm.ai/blog/security-update-march-2026 | opened 2026-12-26
  - Claude Code docs, Other LLM gateways | https://code.claude.com/docs/en/llm-gateway | opened 2026-12-26
  - Claude Code docs, Gateway compatibility guide | https://code.claude.com/docs/en/llm-gateway-protocol | opened 2026-12-26
  - Cloudflare, AI Gateway | https://developers.cloudflare.com/ai-gateway/ | opened 2026-12-26
  - Grab, Grab AI Gateway | https://engineering.grab.com/grab-ai-gateway | 2025-02-19
  - Anthropic, API overview | https://platform.claude.com/docs/en/api/overview | opened 2026-12-26
  - Anthropic, Prompt caching | https://platform.claude.com/docs/en/build-with-claude/prompt-caching | opened 2026-12-26
  - Anthropic, Streaming | https://platform.claude.com/docs/en/build-with-claude/streaming | opened 2026-12-26
  - OpenAI, Create a response | https://developers.openai.com/api/reference/resources/responses/methods/create | opened 2026-12-26
  - OpenAI, Prompt caching | https://developers.openai.com/api/docs/guides/prompt-caching | opened 2026-12-26
---

The first service that calls a model holds a vendor key, a price table and some retry code. The twelfth service holds the twelfth copy. When finance asks which team spent the money, or a key leaks, nobody can answer from one place.

A [[model gateway|model-gateway]] is one internal service that stands between all your code and all your vendors. You know the pattern as an API gateway or a [[reverse proxy|reverse-proxy]]. You build a small one here, and then look at what it costs you: a new thing that can fail, and that everything depends on.

### What runs on this page

The gateway is real code. The two vendors behind it are **stand-ins**: they check the login and the required fields as the vendors document them, and answer one fixed sentence. No model runs and no key is needed. Token counts are an estimate (4 characters to a token). Prices are from the vendors' pages on 26 December 2026.

## Predict

<predict-q id="p-leak" kind="number" answer="12">

Twelve services share one vendor key. One of them prints it into a public log. You delete the key at the vendor. How many services stop working until they get a new one?

<div slot="reveal">

**12.** With a gateway each service has a key of its own, which only the gateway understands. You block one, and one service stops. The vendor's key never left the gateway, so it does not change at all.

Separate vendor keys per service help too, and you should have them if you have no gateway. Then you manage twelve keys at every vendor, each with its own console.

</div>
</predict-q>

## Play

1. Send as the **chat** service. Compare the key that comes in with the key the vendor receives.
2. Take **Anthropic** down and look at the log line. Who answered, and does the caller know?
3. Send as **batch** and ask for `careful`. Then try the **lost laptop**. How far does each request get, and what is logged?

<gateway-lab id="gw"></gateway-lab>

The player walks through the request you set up.

<flow-player flow="through-the-gateway" input-from="#gw" title="One request, door by door"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 310" role="img" aria-label="The doors of a gateway in order: who are you, may you use this, is there money, which model, call with our key, then settle and log. A refusal at any door also writes a log line.">
  <text x="14" y="30" font-size="19">1 who are you?</text>
  <text x="14" y="64" font-size="19">2 may you use this?</text>
  <text x="14" y="98" font-size="19">3 is there money?</text>
  <path class="ink" d="M10 114 L200 114"/>
  <text x="210" y="119" font-size="15" class="soft">free so far</text>
  <text x="14" y="142" font-size="19">4 who can answer?</text>
  <text x="14" y="176" font-size="19">5 call, with OUR key</text>
  <text x="14" y="210" font-size="19">6 settle and log</text>
  <path class="ink hl" d="M12 218 Q80 224 160 217"/>
  <text x="14" y="258" font-size="16" class="soft">stopped at door 1, 2 or 3?</text>
  <text x="14" y="280" font-size="16" class="soft">it still gets a log line</text>
</svg>
</figure>

<catch-up id="api-key-safety">

In this lesson: the vendor's key lives in one place, the gateway. A service holds a key that is worthless anywhere else.

</catch-up>

A gateway puts four jobs in one place.

| Job | What the gateway does | Without it |
|---|---|---|
| **Keys** | Gives each service a [[virtual key|virtual-key]], and swaps it for the vendor's key on the way out | Vendor keys in every service |
| **Budgets** | Holds and settles money per team, before and after the call | One team spends everybody's limit |
| **Routing** | Turns a name such as `quick` into a model, and moves to the next when a vendor is down | A model id in twelve code bases |
| **Logging** | One line for every request, in one shape | Twelve formats, some empty |

Three of these have lessons of their own: [budgets](#/l/12-production/budgets-and-graceful-failure), [fallbacks](#/l/12-production/fallbacks-and-outages) and [traces](#/l/12-production/traces). The gateway is where they run once instead of twelve times.

**The name matters more than it looks.** Callers ask for `quick`, never for `claude-haiku-5-5`. This [[model alias|model-alias]] is a promise about a job. When you change the model behind it, no service is deployed. That is also a danger: every service gets a new model at the same moment, and nobody ran its tests. So a change behind an alias is a release, with [versions](#/l/12-production/versioning-prompts-and-models) and [a canary](#/l/12-production/cicd-canary-and-rollback).

<predict-q id="p-order" kind="choice">

A request comes in with an expired key, for a model that does not exist, from a team with no money left. What should the gateway answer?

- <span data-correct>Only that the key is not valid</span>
- All three problems, so that they can be fixed at once
- That the budget is used up, since that costs money

<div slot="reveal">

**Only the key.** Until door 1 is passed you do not know who is asking. A list of your models, or the state of a team's budget, is information for people you know.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 470 130" role="img" aria-label="The caller sends gw-chat-7f3a to the gateway. The gateway sends vendor-secret-A to the vendor. The first key never goes further, the second never comes back.">
  <text x="12" y="40" font-size="19">chat</text>
  <path class="ink" d="M60 34 L166 34 M156 27 L168 34 L156 41"/>
  <text x="62" y="22" font-size="15">gw-chat-7f3a</text>
  <text x="178" y="40" font-size="20">gateway</text>
  <path class="ink" d="M258 34 L380 34 M370 27 L382 34 L370 41"/>
  <text x="258" y="22" font-size="15">vendor-secret-A</text>
  <text x="392" y="40" font-size="19">vendor</text>
  <path class="ink hl" d="M176 50 Q216 56 252 49"/>
  <text x="12" y="88" font-size="17">the left key stops here. the right key starts here.</text>
  <text x="12" y="114" font-size="16" class="soft">neither one is ever written to a log</text>
</svg>
</figure>

## Code along

The gateway here has two names. `quick` goes to `claude-haiku-5-5`, then `gpt-6-luna`. `careful` goes to `claude-sonnet-5-6`, then `gpt-6.2-sol`. The chat service may use both names, and batch may use `quick` only.

A caller's request has one shape for every vendor: `{"model", "system", "text", "max_tokens"}`. Loaded for you: `KEYS`, `SECRETS` (the vendors' keys), `ROUTES`, `send` (the stand-in vendors), `BUDGET` and `LOG`. `reset(down=[...])` starts a new day.

### Step 1: who is asking?

The gateway does not store the keys it gives out. It stores a **fingerprint**: a one-way hash. If somebody copies your table, they cannot use it to log in. Each row says which team the key belongs to, which names it may use, when it ends and whether it is blocked.

<py-cell id="s1-who" title="Step 1 · from a key to a team" uses="gateway_desk">
<script type="text/x-python" data-part="starter">
def who(authorization):
    """The row of this key, or None when it may not come in."""
    key = authorization.removeprefix("Bearer ")
    row = KEYS.get(____)                        # KEYS is indexed by fingerprint(key)
    if row is None or ____:                     # blocked, or its last day is before TODAY
        return None
    return row

for key in ("gw-chat-7f3a", "gw-laptop-55d0", "gw-trial-2b8e", "gw-guess"):
    row = who("Bearer " + key)
    print(f"{key:15}", row["team"] if row else "no entry")
print("stored:", list(KEYS)[0][:24], "...")
</script>
<script type="text/x-python" data-part="solution">
def who(authorization):
    """The row of this key, or None when it may not come in."""
    key = authorization.removeprefix("Bearer ")
    row = KEYS.get(fingerprint(key))            # KEYS is indexed by fingerprint(key)
    if row is None or row["blocked"] or row["expires"] < TODAY:       # blocked, or its last day is before TODAY
        return None
    return row

for key in ("gw-chat-7f3a", "gw-laptop-55d0", "gw-trial-2b8e", "gw-guess"):
    row = who("Bearer " + key)
    print(f"{key:15}", row["team"] if row else "no entry")
print("stored:", list(KEYS)[0][:24], "...")
</script>
<script type="text/x-python" data-part="check">
assert who("Bearer gw-chat-7f3a"), "The chat service has a good key and was turned away. Look it up with KEYS.get(fingerprint(key)), and refuse only when it is blocked or expired."
assert who("Bearer gw-chat-7f3a")["team"] == "chat", "This key belongs to the team chat."
assert who("Bearer gw-laptop-55d0") is None, "The lost laptop's key is blocked and still got in. Test row['blocked']."
assert who("Bearer gw-trial-2b8e") is None, "This key ended on 2026-12-20 and still got in. Dates written year-month-day compare as text: row['expires'] < TODAY."
assert who("Bearer " + list(KEYS)[0]) is None, "A fingerprint from the table was accepted as a key. Then a copy of the table opens the door. Hash what the caller sent before you look it up."
KEYS[fingerprint("gw-test")] = {"team": "chat", "models": set(), "expires": TODAY, "blocked": False}
assert who("Bearer gw-test"), "A key that ends today is still good today. Use < and not <=."
del KEYS[fingerprint("gw-test")]
</script>
<div data-hint>The table is indexed by hash: <code>KEYS.get(fingerprint(key))</code>.</div>
<div data-hint>Two reasons to refuse: <code>row["blocked"] or row["expires"] &lt; TODAY</code>.</div>
</py-cell>

### Step 2: one request, two shapes

<catch-up id="api-request">

In this lesson: the same question goes to two vendors. The login and the four values are the same. The names of the fields are not.

</catch-up>

Each vendor wants its own field names. Fill in the login, and OpenAI's names for the system text and the output limit. The stand-ins answer 400 to a field they do not know, and say which.

<py-cell id="s2-wire" title="Step 2 · translate" uses="gateway_desk">
<script type="text/x-python" data-part="starter">
def to_wire(vendor, model, ask):
    """(headers, body) in this vendor's shape."""
    headers = {"authorization": "Bearer " + ____}        # whose key goes out?
    if vendor == "anthropic":                            # Messages API
        headers["anthropic-version"] = VERSION
        return headers, {"model": model, "max_tokens": ask["max_tokens"], "system": ask["system"],
                         "messages": [{"role": "user", "content": ask["text"]}]}
    return headers, {"model": model,                     # Responses API
                     "____": ask["max_tokens"],
                     "____": ask["system"],
                     "input": ask["text"]}

ask = {"model": "quick", "system": "Answer in one sentence.", "text": "Where is parcel 4417?", "max_tokens": 200}
for vendor, model in ROUTES["quick"]:
    status, reply = send(vendor, *to_wire(vendor, model, ask))
    print(vendor, status, from_wire(vendor, reply) if status == 200 else reply)
</script>
<script type="text/x-python" data-part="solution">
def to_wire(vendor, model, ask):
    """(headers, body) in this vendor's shape."""
    headers = {"authorization": "Bearer " + SECRETS[vendor]}        # whose key goes out?
    if vendor == "anthropic":                            # Messages API
        headers["anthropic-version"] = VERSION
        return headers, {"model": model, "max_tokens": ask["max_tokens"], "system": ask["system"],
                         "messages": [{"role": "user", "content": ask["text"]}]}
    return headers, {"model": model,                     # Responses API
                     "max_output_tokens": ask["max_tokens"],
                     "instructions": ask["system"],
                     "input": ask["text"]}

ask = {"model": "quick", "system": "Answer in one sentence.", "text": "Where is parcel 4417?", "max_tokens": 200}
for vendor, model in ROUTES["quick"]:
    status, reply = send(vendor, *to_wire(vendor, model, ask))
    print(vendor, status, from_wire(vendor, reply) if status == 200 else reply)
</script>
<script type="text/x-python" data-part="check">
_ask = {"model": "quick", "system": "S", "text": "T", "max_tokens": 7}
_h, _b = to_wire("openai", "gpt-6-luna", _ask)
assert SECRETS["anthropic"] not in str(_h), "OpenAI was sent Anthropic's key. That is a leak to another company. Pick the key by vendor: SECRETS[vendor]."
assert _h["authorization"] == "Bearer " + SECRETS["openai"], f"The vendor needs its own key: SECRETS[vendor]. You sent {_h['authorization']!r}."
assert to_wire("anthropic", "m", _ask)[0]["authorization"] == "Bearer " + SECRETS["anthropic"], "Anthropic's request must carry Anthropic's key: SECRETS[vendor]."
_s, _r = send("openai", _h, _b)
assert _s == 200, f"The stand-in for OpenAI refused: {_r['error']}. The Responses API calls them max_output_tokens and instructions."
assert _b.get("max_output_tokens") == 7 and _b.get("instructions") == "S", f"The values are in the wrong fields: {_b}. The output limit goes into max_output_tokens, the system text into instructions."
</script>
<div data-hint>The vendor's key: <code>SECRETS[vendor]</code>.</div>
<div data-hint>The Responses API says <code>max_output_tokens</code> and <code>instructions</code>.</div>
</py-cell>

`from_wire` is given. It turns both replies back into one shape, so that callers and logs never see the difference. It hides a trap, which is Experiment 2.

### Step 3: who can answer?

`ROUTES["quick"]` lists models in order. Try the first. When the vendor is in trouble (429, 500, 502, 503, 529), try the next. When the *request* is wrong (400), stop: the next vendor would refuse it too, or answer something you did not mean. [Fallbacks](#/l/12-production/fallbacks-and-outages) adds the circuit breaker to this loop.

<py-cell id="s3-route" title="Step 3 · down the route" uses="gateway_desk" needs="s2-wire">
<script type="text/x-python" data-part="starter">
def first_up(ask):
    """(answer or None, what was tried)"""
    tried = []
    for vendor, model in ROUTES[ask["model"]]:
        status, reply = send(vendor, *to_wire(vendor, model, ask))
        tried.append(f"{model} {status}")
        if status == 200:
            return {"model": ____, **from_wire(vendor, reply)}, tried    # who really answered
        if ____:                                    # not the vendor's trouble (see TRY_NEXT)
            break
    return None, tried

ask = {"model": "quick", "system": "Answer in one sentence.", "text": "Where is parcel 4417?", "max_tokens": 200}
for down in ([], ["anthropic"], ["anthropic", "openai"]):
    reset(down)
    answer, tried = first_up(ask)
    print("down:", down, "\n   tried:", tried, "\n   answered by:", answer and answer["model"])
</script>
<script type="text/x-python" data-part="solution">
def first_up(ask):
    """(answer or None, what was tried)"""
    tried = []
    for vendor, model in ROUTES[ask["model"]]:
        status, reply = send(vendor, *to_wire(vendor, model, ask))
        tried.append(f"{model} {status}")
        if status == 200:
            return {"model": model, **from_wire(vendor, reply)}, tried    # who really answered
        if status not in TRY_NEXT:                  # not the vendor's trouble (see TRY_NEXT)
            break
    return None, tried

ask = {"model": "quick", "system": "Answer in one sentence.", "text": "Where is parcel 4417?", "max_tokens": 200}
for down in ([], ["anthropic"], ["anthropic", "openai"]):
    reset(down)
    answer, tried = first_up(ask)
    print("down:", down, "\n   tried:", tried, "\n   answered by:", answer and answer["model"])
</script>
<script type="text/x-python" data-part="check">
_ask = {"model": "quick", "system": "S", "text": "T", "max_tokens": 7}
reset(["anthropic"])
_a, _t = first_up(_ask)
assert _a is not None, "Anthropic was down with a 503 and nobody asked OpenAI. 503 is in TRY_NEXT, so go on. Stop only when status not in TRY_NEXT."
assert _a["model"] == "gpt-6-luna", f"gpt-6-luna answered, and the answer says {_a['model']!r}. Report the model that was called, not the name that was asked for: a bill and a bug report need the real one."
reset()
_real = send
def send(vendor, headers, body):
    WIRE.append(vendor)
    return 400, {"error": "bad request"}
_a, _t = first_up(_ask)
_n = len(WIRE)
send = _real
reset()
assert _a is None and _n == 1, f"The first vendor said 400: the request is wrong. You then sent it to {_n - 1} more. Break when status not in TRY_NEXT."
</script>
<div data-hint>The caller asked for <code>quick</code>. The one that answered is <code>model</code>.</div>
<div data-hint><code>TRY_NEXT</code> is the set of statuses worth another vendor. Stop on the others: <code>status not in TRY_NEXT</code>.</div>
</py-cell>

### Step 4: the whole gateway

Now put the doors in order. `done` is given: it writes the log line and returns, so no path can forget to log. `worst(ask)` is the most this request can cost. `BUDGET.hold` sets that much aside, and `BUDGET.settle(team, held, used)` replaces it with the real cost.

<py-cell id="s4-handle" title="Step 4 · every door, one log line" uses="gateway_desk" needs="s1-who,s2-wire,s3-route">
<script type="text/x-python" data-part="starter">
def handle(authorization, ask):
    row = who(authorization)
    line = {"team": row["team"] if row else None, "asked": ask["model"], "used": None, "tried": [], "cost": 0}
    def done(status, body):
        LOG.append({**line, "status": status})
        return status, body

    if row is None:
        return done(401, "unknown, expired or blocked key")
    if ____:                                               # this key may not use this name
        return done(403, f"team {row['team']} may not use {ask['model']}")
    hold = worst(ask)
    if not BUDGET.hold(row["team"], hold):
        return done(402, f"the budget of team {row['team']} is used up")
    answer, line["tried"] = first_up(ask)
    if answer is None:
        ____                                               # nobody answered: give the money back
        return done(502, "no model on this route could answer")
    line["used"] = answer["model"]
    line["cost"] = cost(____, answer["input"], answer["output"], answer["cached"])
    BUDGET.settle(row["team"], hold, line["cost"])
    return done(200, answer["text"])

ask = {"model": "quick", "system": "Answer in one sentence.", "text": "Where is parcel 4417?", "max_tokens": 200}
reset(down=["anthropic"])
handle("Bearer gw-chat-7f3a", ask)
handle("Bearer gw-batch-91c2", {**ask, "model": "careful"})
handle("Bearer gw-laptop-55d0", ask)
for line in LOG:
    print(line)
</script>
<script type="text/x-python" data-part="solution">
def handle(authorization, ask):
    row = who(authorization)
    line = {"team": row["team"] if row else None, "asked": ask["model"], "used": None, "tried": [], "cost": 0}
    def done(status, body):
        LOG.append({**line, "status": status})
        return status, body

    if row is None:
        return done(401, "unknown, expired or blocked key")
    if ask["model"] not in row["models"]:                  # this key may not use this name
        return done(403, f"team {row['team']} may not use {ask['model']}")
    hold = worst(ask)
    if not BUDGET.hold(row["team"], hold):
        return done(402, f"the budget of team {row['team']} is used up")
    answer, line["tried"] = first_up(ask)
    if answer is None:
        BUDGET.settle(row["team"], hold, 0)                # nobody answered: give the money back
        return done(502, "no model on this route could answer")
    line["used"] = answer["model"]
    line["cost"] = cost(answer["model"], answer["input"], answer["output"], answer["cached"])
    BUDGET.settle(row["team"], hold, line["cost"])
    return done(200, answer["text"])

ask = {"model": "quick", "system": "Answer in one sentence.", "text": "Where is parcel 4417?", "max_tokens": 200}
reset(down=["anthropic"])
handle("Bearer gw-chat-7f3a", ask)
handle("Bearer gw-batch-91c2", {**ask, "model": "careful"})
handle("Bearer gw-laptop-55d0", ask)
for line in LOG:
    print(line)
</script>
<script type="text/x-python" data-part="check">
_ask = {"model": "quick", "system": "S", "text": "my name is Ana", "max_tokens": 200}
reset()
assert handle("Bearer gw-chat-7f3a", _ask)[0] == 200, f"The chat service has a good key, may use quick and has money. It got {LOG[-1]['status']}. The second door refuses when ask['model'] is NOT in row['models']."
assert LOG[-1]["cost"] == 2_000 // 5 + 40 * 500, f"4 tokens in at 100 and 40 out at 500 is 20,400 billionths of a dollar. You logged {LOG[-1]['cost']}. Price the model that answered: answer['model']."
_s, _b = handle("Bearer gw-batch-91c2", {**_ask, "model": "careful"})
assert _s == 403 and len(WIRE) == 1, f"Batch may use quick only, and asked for careful. Expected 403 and no call to a vendor. Got {_s} after {len(WIRE) - 1} call(s)."
reset(down=["anthropic", "openai"])
assert handle("Bearer gw-chat-7f3a", _ask)[0] == 502, "With both vendors down the answer is 502."
assert BUDGET.held["chat"] == 0, f"Nobody answered, and {BUDGET.held['chat']:,} billionths of a dollar are still held. In a long outage the held money grows until the team is locked out with nothing spent. Call BUDGET.settle(row['team'], hold, 0)."
assert BUDGET.spent["chat"] == 0, "Nobody answered, so nothing was spent. Settle with a used amount of 0."
assert "Ana" not in str(LOG) and "gw-" not in str(LOG) and "secret" not in str(LOG), "The log holds the user's text or a key. Log who, what, how much and how it ended."
reset()
</script>
<div data-hint>Door 2: <code>ask["model"] not in row["models"]</code>. The model to price is the one that answered, <code>answer["model"]</code>.</div>
<div data-hint>Giving money back is settling with nothing used: <code>BUDGET.settle(row["team"], hold, 0)</code>.</div>
</py-cell>

Three requests, three lines, and only one reached a vendor. The first line says that `quick` was answered by `gpt-6-luna` after a 503 from the other. When a user says "the answers felt different at noon", that line is what you look for.

## Break it

<break-it id="b1">

**Experiment 1: one noisy team.** The vendor accepts 60 requests a minute for your whole company. Chat needs about 20. Batch starts a job that asks 5 times a second and tries again when it is refused. The gateway lets everything through.

<predict-q id="b1-p" kind="choice">

Of chat's 20 requests a minute, about how many are answered?

- All 20: 60 is enough for them
- About 12
- <span data-correct>About 4</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · 60 for everybody" uses="gateway_desk">
<script type="text/x-python" data-part="starter">
def no_rule(team, used):
    return True

def batch_at_most_40(team, used):               # used: requests let through this minute, by team
    return team != "batch" or used["batch"] < 40

for rule in (no_rule, batch_at_most_40):
    count = shared_minutes(rule, minutes=30)
    for team, (asked, answered) in count.items():
        print(f"{rule.__name__:17} {team:6} {answered / 30:4.0f} of {asked / 30:3.0f} a minute")
</script>
</py-cell>

<div slot="why">

**About 4.** Batch asks 300 times a minute, so the 60 are gone after about 12 seconds. For the rest of the minute chat gets nothing. Chat did nothing wrong, and its own dashboard shows a vendor that refuses it.

A limit of 40 on batch gives chat 19 of its 20. The gateway is the only place that sees both teams, so it is the only place that can do this. Grab describes the same thing from its own gateway: "we have encountered issues where batch usage interfered with the uptime of online services."

Better still, send work that can wait to [a batch API](#/l/12-production/batching-for-cost), which has limits of its own.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the same number, two meanings.** One request reads 20,000 tokens from the vendor's cache and 500 new ones, and writes 100. Both models have the same prices. The gateway logs `input_tokens` × price for each vendor, and ignores the cache fields.

<predict-q id="b2-p" kind="choice">

What will the ledger say?

- The same for both vendors, a little too high
- <span data-correct>Too low for Anthropic, too high for OpenAI</span>
- Too high for both

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · input_tokens" uses="gateway_desk">
<script type="text/x-python" data-part="starter">
# The same request, as each vendor reports it.
usage = {
    "anthropic": ("claude-sonnet-5-6", {"input_tokens": 500, "cache_read_input_tokens": 20000, "cache_creation_input_tokens": 0, "output_tokens": 100}),
    "openai": ("gpt-6.2-sol", {"input_tokens": 20500, "input_tokens_details": {"cached_tokens": 20000}, "output_tokens": 100}),
}
for vendor, (model, u) in usage.items():
    logged = cost(model, u["input_tokens"], u["output_tokens"])
    true = cost(model, 20500, 100, cached=20000)
    print(f"{vendor:10} input_tokens {u['input_tokens']:6}   logged ${logged / DOLLAR:.4f}   true ${true / DOLLAR:.4f}")
</script>
</py-cell>

<div slot="why">

**The true cost is $0.0040 at both. The ledger says $0.0020 for one and $0.0420 for the other**, 21 times as much for the same work.

Anthropic's `input_tokens` counts only what came *after* the cached part. OpenAI's counts everything, and `cached_tokens` says how much of it was cached. Both are documented. A gateway that copies the field by its name will route traffic to the wrong vendor for the wrong reason.

This is the general risk of one shape for all: two fields with the same name and different meanings. Check your ledger against each vendor's invoice every month.

</div>
</break-it>

## In real models

What we expect to last:

- **One place that knows every caller and every vendor.** Keys, money and logs belong there.
- **Callers ask for a job, not for a model.**
- **The gateway is now part of every outage.** Its uptime is the most your AI features can have.

<wild-card id="grab-ai-gateway-base-url" ask></wild-card>

<right-now checked="2026-12-26">

**Three ways to get one.** <claim-tag kind="documented"></claim-tag>

| | What it is | Worth knowing |
|---|---|---|
| LiteLLM | Open source, you run it. Virtual keys, teams, budgets, routing, fallbacks | Keys and spending need a Postgres database. It hands every request an id in the header `x-litellm-call-id`. Prompts can be kept out of the logs with `turn_off_message_logging` |
| Cloudflare AI Gateway | Hosted. Logs, analytics, caching, rate limits, model aliases and fallbacks | Your prompts pass through one more company |
| Claude apps gateway, and gateways your organisation runs for Claude Code | Coding agents are callers too | Anthropic "doesn't endorse, maintain, or audit third-party gateway products" |

**What it adds in time.** LiteLLM's own benchmark, with a pretend model behind it: 8 ms at p95 for 1,170 requests a second on four instances, in one of its tests. In another, one pod went from 47 ms to 651 ms at p99 when load doubled. [Load testing](#/l/12-production/load-testing) shows how to find that point. Against a model that takes seconds, a healthy gateway is hard to notice.

**What it adds in risk.** On 24 March 2026 two versions of the LiteLLM Python package, 1.82.7 and 1.82.8, were published with code that stole credentials: environment variables, cloud keys, database passwords. Its makers say the affected window was 10:39 to 16:00 UTC, and that the official Docker image was not affected, because it pins its dependencies. A gateway holds every key you have, so it is a prime target. Pin versions, and give it as few other secrets as you can.

Sources: [LiteLLM: virtual keys](https://docs.litellm.ai/docs/proxy/virtual_keys) · [logging](https://docs.litellm.ai/docs/proxy/logging) · [benchmarks](https://docs.litellm.ai/docs/benchmarks) · [security update](https://docs.litellm.ai/blog/security-update-march-2026) · [Cloudflare](https://developers.cloudflare.com/ai-gateway/) · [Claude Code: gateways](https://code.claude.com/docs/en/llm-gateway)

</right-now>

**When not to have one.** With one service and one vendor, use a small module in that service with the same four jobs. It becomes the gateway later, when a second team needs it.

**What to do with this as an engineer**

1. Give every service its own key, with an owner and an end date.
2. Log the model that answered, not only the name that was asked for.
3. Put a limit on every key before you need it.
4. Run at least two copies, and test what your product does when both are gone.

## Go deeper

### One meaning for usage

Experiment 2 showed the trap. Here is the repair, with one more part: *writing* to a cache costs extra. For both models here a write costs 1.25 times the input price (Anthropic's 5-minute cache, OpenAI's 30-minute one). So input has three prices, and the parts must not overlap.

- Anthropic: `input_tokens`, `cache_read_input_tokens` and `cache_creation_input_tokens` are three separate parts. Add them up for the total.
- OpenAI: `input_tokens` is the total. `cached_tokens` and `cache_write_tokens`, inside `input_tokens_details`, are parts **of** it.

<py-cell id="d1-usage" title="Exercise · three parts that never overlap" uses="gateway_desk">
<script type="text/x-python" data-part="starter">
def parts(vendor, usage):
    """(new, read from cache, written to cache) tokens, never counted twice"""
    if vendor == "anthropic":
        return ____
    details = usage["input_tokens_details"]
    read, written = details["cached_tokens"], details["cache_write_tokens"]
    return ____, read, written

def true_cost(vendor, model, usage):
    price_in, price_out, price_cached = PRICES[model]
    new, read, written = parts(vendor, usage)
    return new * price_in + read * price_cached + written * price_in * 5 // 4 + usage["output_tokens"] * price_out

# the same request twice: 12,000 tokens in, of which 4,000 were read from the cache and 7,000 written to it
a = {"input_tokens": 1000, "cache_read_input_tokens": 4000, "cache_creation_input_tokens": 7000, "output_tokens": 100}
o = {"input_tokens": 12000, "input_tokens_details": {"cached_tokens": 4000, "cache_write_tokens": 7000}, "output_tokens": 100}
print("anthropic", parts("anthropic", a), f"${true_cost('anthropic', 'claude-sonnet-5-6', a) / DOLLAR:.4f}")
print("openai   ", parts("openai", o), f"${true_cost('openai', 'gpt-6.2-sol', o) / DOLLAR:.4f}")
</script>
<script type="text/x-python" data-part="solution">
def parts(vendor, usage):
    """(new, read from cache, written to cache) tokens, never counted twice"""
    if vendor == "anthropic":
        return usage["input_tokens"], usage["cache_read_input_tokens"], usage["cache_creation_input_tokens"]
    details = usage["input_tokens_details"]
    read, written = details["cached_tokens"], details["cache_write_tokens"]
    return usage["input_tokens"] - read - written, read, written

def true_cost(vendor, model, usage):
    price_in, price_out, price_cached = PRICES[model]
    new, read, written = parts(vendor, usage)
    return new * price_in + read * price_cached + written * price_in * 5 // 4 + usage["output_tokens"] * price_out

# the same request twice: 12,000 tokens in, of which 4,000 were read from the cache and 7,000 written to it
a = {"input_tokens": 1000, "cache_read_input_tokens": 4000, "cache_creation_input_tokens": 7000, "output_tokens": 100}
o = {"input_tokens": 12000, "input_tokens_details": {"cached_tokens": 4000, "cache_write_tokens": 7000}, "output_tokens": 100}
print("anthropic", parts("anthropic", a), f"${true_cost('anthropic', 'claude-sonnet-5-6', a) / DOLLAR:.4f}")
print("openai   ", parts("openai", o), f"${true_cost('openai', 'gpt-6.2-sol', o) / DOLLAR:.4f}")
</script>
<script type="text/x-python" data-part="check">
_o = {"input_tokens": 100, "input_tokens_details": {"cached_tokens": 30, "cache_write_tokens": 50}, "output_tokens": 1}
assert parts("openai", _o)[0] != 70, "You took off the cached tokens and not the written ones. Both are parts of OpenAI's input_tokens: 100 - 30 - 50 = 20."
assert tuple(parts("openai", _o)) == (20, 30, 50), f"OpenAI's 100 is the total, so new = 100 - 30 - 50 = 20. You returned {parts('openai', _o)}."
_a = {"input_tokens": 20, "cache_read_input_tokens": 30, "cache_creation_input_tokens": 50, "output_tokens": 1}
assert tuple(parts("anthropic", _a)) == (20, 30, 50), f"Anthropic's three fields are already separate: return them as they are, in the order new, read, written. You returned {parts('anthropic', _a)}."
assert true_cost("anthropic", "claude-sonnet-5-6", _a) == true_cost("openai", "gpt-6.2-sol", _o), "The same work at the same prices must cost the same at both."
</script>
<div data-hint>For Anthropic return the three fields as they are, in the order new, read, written. Subtract nothing.</div>
<div data-hint>For OpenAI the new part is what is left: <code>usage["input_tokens"] - read - written</code>.</div>
</py-cell>

### What the gateway does to your uptime

Two vendors that are each up 99% of the time, and fail independently, give 99.99% together. ([Fallbacks](#/l/12-production/fallbacks-and-outages) says why independence is a generous assumption.) Now every request also passes the gateway. Things in a row multiply.

<py-cell id="d2-up" title="Exercise · minutes down in a month" uses="gateway_desk">
<script type="text/x-python" data-part="starter">
def up(gateway, vendors):
    """Share of the time that a request gets an answer: the gateway works AND at least one vendor does."""
    all_down = 1.0
    for v in vendors:
        all_down *= ____
    return ____

def minutes_down(share, days=30):
    return (1 - share) * days * 24 * 60

for name, gateway, vendors in (("one vendor, no gateway", 1, [0.99]), ("two vendors, perfect gateway", 1, [0.99, 0.99]),
                               ("two vendors, gateway 99.9%", 0.999, [0.99, 0.99]), ("two vendors, gateway 98%", 0.98, [0.99, 0.99])):
    print(f"{name:30} {up(gateway, vendors):.3%}  {minutes_down(up(gateway, vendors)):4.0f} minutes")
</script>
<script type="text/x-python" data-part="solution">
def up(gateway, vendors):
    """Share of the time that a request gets an answer: the gateway works AND at least one vendor does."""
    all_down = 1.0
    for v in vendors:
        all_down *= 1 - v
    return gateway * (1 - all_down)

def minutes_down(share, days=30):
    return (1 - share) * days * 24 * 60

for name, gateway, vendors in (("one vendor, no gateway", 1, [0.99]), ("two vendors, perfect gateway", 1, [0.99, 0.99]),
                               ("two vendors, gateway 99.9%", 0.999, [0.99, 0.99]), ("two vendors, gateway 98%", 0.98, [0.99, 0.99])):
    print(f"{name:30} {up(gateway, vendors):.3%}  {minutes_down(up(gateway, vendors)):4.0f} minutes")
</script>
<script type="text/x-python" data-part="check">
assert abs(up(1, [0.9]) - 0.9) < 1e-9, f"A perfect gateway and one vendor at 90% give 90%. You got {up(1, [0.9]):.4f}."
assert abs(up(1, [0.9, 0.8]) - 0.98) < 1e-9, f"Both down: 0.1 x 0.2 = 0.02, so 0.98. You got {up(1, [0.9, 0.8]):.4f}. Multiply the shares of time each is down: 1 - v."
assert abs(up(0.5, [0.9, 0.8]) - 0.49) < 1e-9, f"A gateway that works half the time halves everything: 0.5 x 0.98 = 0.49. You got {up(0.5, [0.9, 0.8]):.4f}."
</script>
<div data-hint>A vendor is down for <code>1 - v</code> of the time.</div>
<div data-hint>At least one vendor works: <code>1 - all_down</code>. And the gateway too: multiply.</div>
</py-cell>

<figure class="hand-note">
<svg viewBox="0 0 440 96" role="img" aria-label="In a row, multiply: gateway 0.999 times vendors 0.9999 is 0.9989.">
  <text x="12" y="34" font-size="20">0.999 × 0.9999 = 0.9989</text>
  <path class="ink hl" d="M10 42 Q36 47 62 41"/>
  <text x="12" y="74" font-size="16" class="soft">the gateway is the weakest link, so work on that one</text>
</svg>
</figure>

A gateway at 99.9% turns 4 minutes into 48. That is still far better than 432 with one vendor. A gateway at 98% is worse than having none. So:

- Run several copies behind a load balancer, in more than one zone.
- Keep doors 1 to 3 working when their database is not. Cache the key table in memory for some minutes. Decide in advance whether requests pass when the budget store is down. Most products should let them through for a short time, with a hard limit per copy.
- Never let logging block an answer. Write the line to a queue, and count the lines you drop.
- Release it with more care than any single service, because everything breaks together.

### Translate, or pass through?

Your gateway offers one shape for all vendors. Many real ones also offer the vendor's own shape, and only swap the key.

| | One shape for all | The vendor's own shape, passed through |
|---|---|---|
| Switching vendor | Change a route | Change the caller |
| New vendor features | Wait until the gateway knows them | Work on the first day |
| Vendor's own SDKs and tools | Often do not fit | Fit |
| Typical failure | A field is quietly dropped or changes meaning | A path or header is missing |

Tools, images, thinking and caching differ between vendors in ways that no common shape covers well. Claude Code's guide for gateway operators is strict about this: forward the `anthropic-beta` header "verbatim; don't allowlist individual values". A common compromise is one shape for simple calls, and pass-through for agents.

An alias has a similar limit. A prompt tuned for one model may do worse on the next one down the route. Test every model on a route with the same cases.

### Streaming

Most chat traffic is streamed: the reply arrives in small events. For a gateway this changes three things.

1. **Pass each event on at once.** A proxy that collects the reply first destroys the point of it. Claude Code's guide says: "If your gateway buffers a response until it is complete, Claude Code stalls."
2. **The bill comes in pieces.** Anthropic sends the input count in the first event and the output count near the end, and says these counts are *cumulative*. Keep the last one. Adding them up counts the same tokens again.
3. **The status is sent before the end.** After the first event you have said 200. If the vendor fails halfway, you cannot switch models silently: the reader has half an answer. Fall back only before the first event.

When a caller hangs up in the middle, cancel the call to the vendor and settle with what you know. If the last count never came, estimate from the text you passed on and mark the line as an estimate. Do not settle with zero: the tokens were made.

### Share what is free, protect what is needed

A fixed limit of 40 for batch protects chat, and it also applies at night, when chat sleeps. LiteLLM documents a softer rule: while total use is below a threshold, "any key may use idle capacity", and above it each group is held to a reserved share.

<py-cell id="d3-share" title="Run · a reserve instead of a cap" uses="gateway_desk">
<script type="text/x-python" data-part="starter">
RESERVED = {"chat": 24, "batch": 36}          # of the 60 a minute
FREE_BELOW = 30                               # while fewer than this were used, anybody may

def reserve(team, used):
    return sum(used.values()) < FREE_BELOW or used[team] < RESERVED[team]

for name, rule in (("cap of 40 on batch", lambda team, used: team != "batch" or used["batch"] < 40), ("reserve", reserve)):
    count = shared_minutes(rule, minutes=30)
    print(name, {team: f"{answered / asked:.0%}" for team, (asked, answered) in count.items()},
          "| used of the vendor's limit:", f"{sum(a for _, a in count.values()) / 1800:.0%}")
</script>
</py-cell>

Chat goes from 94% to 99%, because its reserve of 24 covers its busier minutes. Batch pays for it. Try `FREE_BELOW = 60`: the vendor's limit is now fully used, and chat is back at 20%. No rule gives both, because a request that was let through cannot be taken back. Choose who waits.

### What a log line may hold

Your line has the team, the name asked, the model used, the attempts, the cost and the status. Add the time, the duration, the token counts and an id that you also return to the caller.

It does not hold the prompt. A gateway sees every prompt in the company, so a log with the text is the most sensitive table you own. Some companies keep it on purpose, for audits, and then need access rules, an end date and [personal data](#/l/12-production/guardrails-and-personal-data) removed. Decide it, do not drift into it.

Two more leaks to close. Keep the caller's own headers out of the request to the vendor. And if the gateway [caches answers](#/l/12-production/prompt-and-semantic-caching), make the team part of the cache key, or one team reads another's answer.

### Changing a key without an outage

Vendor keys: create the new one, let the gateway use it, watch for a day, delete the old one. Only the gateway changes. Virtual keys: allow two live keys per service, so that a service can move while both work. Give every key an end date, so that forgotten ones die alone.

### Common bugs

| Symptom | Cause | Fix |
|---|---|---|
| Ledger and invoice disagree at one vendor | Cache fields read as if both vendors meant the same | Three parts that never overlap |
| A team is locked out, nothing spent | Holds that were never settled after errors | Settle on every path, and expire old holds |
| Retries explode in an outage | The caller, the gateway and the SDK all retry | Retry in one place. Turn it off in the others |
| Streams arrive in one piece | A proxy in the path collects them | Turn off buffering on every hop |
| Quality changed and nobody deployed | The model behind an alias changed | Log the real model. Treat it as a release |

### Harder exercises

1. Add a daily limit per key, on top of the one per team. Which one do you name in the error?
2. Let a team pin a model (`quick@2026-12`) while others follow the alias. What must the log show?

### Interview questions

**Why put a gateway in front of model vendors?** Vendor keys stay in one place, cost and limits are kept per team, models are changed by configuration, and every request is logged in one shape. The price is a shared dependency that must be more reliable than what it protects.

**The gateway's database goes down. What should happen?** Known keys keep working from a cache for a limited time. New keys fail. Budget checks fall back to a rough limit per copy. Log lines queue up. You decide this beforehand, because the default is that every AI feature stops.

**How do you attribute cost to a team?** Each request carries a key that belongs to a team. The cost comes from the usage the vendor returned and the model that really answered. Cached input has its own price, and vendors count it differently. Compare with the invoice.

**One team's job makes another team's chat fail. Nobody passed their own limit. Why?** They share the vendor's limit. Give each key a limit, reserve a share for people who are waiting, and move the job to a batch API.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

What does a gateway do with the key a service sends?

<div slot="answer">

It looks up the key's fingerprint, checks that it is live and what it may use, and then calls the vendor with the **vendor's** key. The service's key goes no further, and neither key is logged.

</div>
</recall-q>
<recall-q id="r2">

Anthropic and OpenAI both return `input_tokens`. What is different?

<div slot="answer">

At Anthropic it excludes what was read from or written to the cache. At OpenAI it is the total, with the cached part inside. Same request: 500 against 20,500.

</div>
</recall-q>
<recall-q id="r3" answer="48">

Two vendors give 99.99% together. The gateway in front is up 99.9%. About how many minutes a month are you down?

<div slot="answer">

About **48**: 0.999 × 0.9999 = 99.89%. The gateway, not the vendors, is now most of your downtime.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="litellm-virtual-keys,grab-ai-gateway-post,claude-code-gateway-protocol,litellm-security-march-2026"></res-list>
