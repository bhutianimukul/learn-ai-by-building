"""One small function, chat(), that calls a language model. Three back ends:

  anthropic   a real call to Anthropic's Messages API     (needs your key)
  openai      a real call to OpenAI's Responses API       (needs your key)
  standin     rules in plain Python, further down here    (no key, no network)

    reply = chat([{"role": "user", "content": "What is 17 * 23?"}])
    print(reply["text"])

Standard library only. It runs in a terminal (keys come from the environment
variables ANTHROPIC_API_KEY and OPENAI_API_KEY) and in the browser cells of
the site (keys come from the key box on the page, and stay in memory).

The message format is Anthropic's, with one change: tool results have their
own role, "tool".

    {"role": "user", "content": "text"}
    {"role": "assistant", "content": [{"type": "text", "text": "..."},
                                      {"type": "tool_use", "id": "...", "name": "...", "input": {...}}]}
    {"role": "tool", "content": [{"type": "tool_result", "tool_use_id": "...",
                                  "content": "...", "is_error": False}]}

The request shapes were copied from the providers' docs on 2026-12-25.
research/llm-bridge.md lists the pages.
"""
import ast
import hashlib
import json
import math
import os
import re
import sys

# The cheapest current model of each provider that can use tools.
DEFAULT_MODELS = {"anthropic": "claude-haiku-5-5", "openai": "gpt-6-luna"}
TIMEOUT = 120  # seconds to wait for a whole answer


class LLMError(Exception):
    """A failed call. status is the HTTP status, or None if no answer came back."""

    def __init__(self, status, kind, message, retry_after=None):
        super().__init__(message)
        self.status, self.kind, self.message, self.retry_after = status, kind, message, retry_after


# ---------- what lessons use ----------

def chat(messages, *, system=None, tools=None, model=None, max_tokens=1024, temperature=None, provider=None):
    """Sends the whole conversation, returns one reply. The model remembers nothing between calls."""
    provider = provider or _pick_provider(model)
    if provider not in ("anthropic", "openai", "standin"):
        raise ValueError(f'provider must be "anthropic", "openai" or "standin", not {provider!r}')
    _check(messages, tools)
    if isinstance(max_tokens, bool) or not isinstance(max_tokens, int) or max_tokens < 0:
        raise LLMError(400, "bad_request", "max_tokens must be a whole number, 0 or more.")
    if provider == "openai":
        body = _openai_request(messages, system, tools, model, max_tokens, temperature)
        raw = _post("openai", "https://api.openai.com/v1/responses", {}, body)
        return _openai_reply(raw, body)

    body = _anthropic_request(messages, system, tools, model or DEFAULT_MODELS["anthropic"], max_tokens)
    if provider == "standin":
        body["model"] = StandIn.NAME
        body.pop("output_config", None)
        raw = StandIn(body).reply()
    else:
        if temperature is not None:
            raise LLMError(None, "unsupported", "Anthropic's API no longer accepts temperature. Leave it out.")
        raw = _post("anthropic", "https://api.anthropic.com/v1/messages", {
            "anthropic-version": "2026-10-21",
            "anthropic-dangerous-direct-browser-access": "true",  # without it, calls from a web page are refused
        }, body)
    reply = _anthropic_reply(raw, body, provider)
    if "original" in reply["message"]:
        reply["message"]["original"]["after"] = _fingerprint(system, tools, messages)
    return reply


def tool_result(tool_call_id, content, is_error=False):
    """The message that answers one tool call. Append it to messages."""
    if isinstance(tool_call_id, dict):
        raise ValueError(f"tool_result needs the id of the tool call, a string. You passed a whole dict: {tool_call_id!r}. "
                         'Pass only its id: tool_result(call["id"], ...)')
    if not isinstance(content, str):
        content = json.dumps(content, ensure_ascii=False)
    return {"role": "tool", "content": [
        {"type": "tool_result", "tool_use_id": tool_call_id, "content": content, "is_error": bool(is_error)}]}


def pretty(obj, limit=300):
    """Prints JSON. Strings longer than limit are shortened."""
    def shorten(x):
        if isinstance(x, str) and len(x) > limit:
            return f"{x[:limit]}… ({len(x) - limit} more characters)"
        if isinstance(x, dict):
            return {k: shorten(v) for k, v in x.items()}
        return [shorten(v) for v in x] if isinstance(x, (list, tuple)) else x
    print(json.dumps(shorten(obj), indent=2, ensure_ascii=False, default=str))


# ---------- keys and checks ----------

def _key(provider):
    try:
        import _la_keys  # exists only in the site's browser cells, and only while a cell runs
        return _la_keys.get(provider)
    except ImportError:
        return os.environ.get({"anthropic": "ANTHROPIC_API_KEY", "openai": "OPENAI_API_KEY"}[provider], "").strip()


def _pick_provider(model):
    have = [p for p in ("anthropic", "openai") if _key(p)]
    if model:  # a named model can only run at its own provider
        have = [p for p in have if (p == "anthropic") == model.startswith("claude")]
    return have[0] if have else "standin"


def _check(messages, tools):
    if not isinstance(messages, list) or not messages:
        raise ValueError("messages must be a list with at least one message")
    for m in messages:
        if not isinstance(m, dict) or m.get("role") not in ("user", "assistant", "tool") or "content" not in m:
            raise ValueError('each message needs a "role" ("user", "assistant" or "tool") and "content". '
                             'System text goes in chat(..., system="...")')
        if m["role"] == "tool" and (isinstance(m["content"], str) or any(b.get("type") != "tool_result" for b in m["content"])):
            raise ValueError("a tool message holds tool_result blocks. Make it with tool_result(tool_call_id, content)")
    if isinstance(tools, dict):
        raise ValueError("tools must be a list of tool descriptions, even when there is only one. You passed one dict, "
                         f"with the keys {list(tools)}. Put the description in square brackets: tools=[your_tool]")
    for t in tools or []:
        if not {"name", "description", "input_schema"} <= set(t):
            raise ValueError('each tool needs "name", "description" and "input_schema"')


def _blocks(content):
    return [{"type": "text", "text": content}] if isinstance(content, str) else content


def _result(text, content, stop, tokens_in, tokens_out, model, provider, raw, body, original=None):
    message = {"role": "assistant", "content": content}
    if original:
        # Real models return extra blocks (their private reasoning) that must go back unchanged next time.
        message["original"] = {"provider": provider, "content": original}
    calls = [{"id": b["id"], "name": b["name"], "input": b["input"]} for b in content if b["type"] == "tool_use"]
    return {"text": text, "tool_calls": calls, "stop_reason": stop,
            "usage": {"input_tokens": tokens_in, "output_tokens": tokens_out},
            "model": model, "provider": provider, "message": message, "raw": raw, "request": body}


def _original(message, provider, read):
    """The provider's own blocks, unless the message came from elsewhere or was edited since."""
    kept = message.get("original")
    if kept and kept["provider"] == provider and read(kept["content"]) == message["content"]:
        return kept["content"]


def _fingerprint(system, tools, messages):
    """One short string for everything that comes before a reply."""
    before = [system or "", tools or [], [[m["role"], _blocks(m["content"])] for m in messages]]
    return hashlib.sha256(json.dumps(before, sort_keys=True, default=str).encode()).hexdigest()


# ---------- Anthropic: Messages API ----------

def _anthropic_request(messages, system, tools, model, max_tokens):
    wire = []
    for i, m in enumerate(messages):
        role = "assistant" if m["role"] == "assistant" else "user"  # tool results travel in a user message
        content = _original(m, "anthropic", _anthropic_content)
        # Claude's private reasoning is tied to everything before it. If you cut or changed that, the API can refuse
        # the request (400), so the message then goes back without its reasoning.
        if content and m["original"].get("after") != _fingerprint(system, tools, messages[:i]):
            content = None
        content = content or m["content"] or "(no text)"  # an empty message is refused
        if wire and wire[-1]["role"] == role == "user":  # all results of one turn must be in one message
            wire[-1]["content"] = _blocks(wire[-1]["content"]) + _blocks(content)
        else:
            wire.append({"role": role, "content": content})
    body = {"model": model, "max_tokens": max_tokens, "messages": wire}
    if system:
        body["system"] = system
    if tools:
        body["tools"] = [{k: t[k] for k in ("name", "description", "input_schema")} for t in tools]
    if model == DEFAULT_MODELS["anthropic"]:
        body["output_config"] = {"effort": "low"}  # think briefly: thinking is billed and counts in max_tokens
    return body


def _anthropic_content(blocks):
    keep = {"text": ("type", "text"), "tool_use": ("type", "id", "name", "input")}
    return [{k: b[k] for k in keep[b["type"]]} for b in blocks if b["type"] in keep]


def _anthropic_reply(raw, body, provider):
    content = _anthropic_content(raw["content"])
    text = "".join(b["text"] for b in content if b["type"] == "text")
    stop = {"end_turn": "end", "stop_sequence": "end"}.get(raw["stop_reason"], raw["stop_reason"])
    usage = raw["usage"]
    tokens_in = sum(usage.get(k) or 0 for k in
                    ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens"))
    return _result(text, content, stop, tokens_in, usage["output_tokens"], raw["model"], provider, raw, body,
                   raw["content"] if provider == "anthropic" else None)


# ---------- OpenAI: Responses API ----------

def _openai_request(messages, system, tools, model, max_tokens, temperature):
    items = []  # one flat list: messages, function calls and their outputs
    for m in messages:
        original = _original(m, "openai", _openai_content)
        if original:
            items += original
            continue
        for b in _blocks(m["content"]):
            if b["type"] == "text":
                items.append({"role": m["role"], "content": b["text"]})
            elif b["type"] == "tool_use":
                items.append({"type": "function_call", "call_id": b["id"], "name": b["name"],
                              "arguments": json.dumps(b["input"], ensure_ascii=False)})
            elif b["type"] == "tool_result":  # there is no error flag here, so the text has to say it
                failed = b.get("is_error") and not b["content"].lower().startswith("error")
                items.append({"type": "function_call_output", "call_id": b["tool_use_id"],
                              "output": ("Error: " if failed else "") + b["content"]})
    body = {"model": model or DEFAULT_MODELS["openai"], "max_output_tokens": max_tokens,
            "input": items, "store": False}  # by default OpenAI keeps responses for at least 30 days
    if system:
        body["instructions"] = system
    if tools:  # strict is off, so that optional parameters stay optional
        body["tools"] = [{"type": "function", "name": t["name"], "description": t["description"],
                          "parameters": t["input_schema"], "strict": False} for t in tools]
    if temperature is not None:
        body["temperature"] = temperature
    if body["model"] == DEFAULT_MODELS["openai"]:
        body["reasoning"] = {"effort": "low"}  # think briefly: thinking is billed and counts in the limit
    return body


def _openai_content(items):
    content = []
    for item in items:
        if item["type"] == "message":
            content += [{"type": "text", "text": part.get("text") or part.get("refusal") or ""} for part in item["content"]]
        elif item["type"] == "function_call":
            try:
                args = json.loads(item["arguments"])
            except ValueError:  # cut off by the token limit, or simply wrong
                args = {"invalid_json": item["arguments"]}
            content.append({"type": "tool_use", "id": item["call_id"], "name": item["name"], "input": args})
    return content


def _openai_reply(raw, body):
    if raw.get("status") == "failed":
        raise LLMError(200, "failed", f"OpenAI could not finish: {_scrub((raw.get('error') or {}).get('message'))}")
    content = _openai_content(raw["output"])
    refused = any(p["type"] == "refusal" for i in raw["output"] if i["type"] == "message" for p in i["content"])
    if raw.get("status") == "incomplete":
        reason = (raw.get("incomplete_details") or {}).get("reason")
        stop = {"max_output_tokens": "max_tokens", "content_filter": "refusal"}.get(reason, reason or "incomplete")
    elif refused:
        stop = "refusal"
    else:
        stop = "tool_use" if any(b["type"] == "tool_use" for b in content) else "end"
    text = "".join(b["text"] for b in content if b["type"] == "text")
    return _result(text, content, stop, raw["usage"]["input_tokens"], raw["usage"]["output_tokens"],
                   raw["model"], "openai", raw, body, raw["output"])


# ---------- one HTTP POST, and errors in plain words ----------

def _post(provider, url, headers, body):
    key = _key(provider)
    name = {"anthropic": "Anthropic", "openai": "OpenAI"}[provider]
    if not key:
        raise LLMError(None, "no_key", f"There is no {name} key. Add one, or leave out provider= to use the stand-in.")
    if not re.fullmatch(r"[!-~]+", key):
        raise LLMError(None, "bad_key", f"The {name} key has a space or a strange character in it. Copy it again.")
    headers = {"content-type": "application/json", "authorization": f"Bearer {key}", **headers}
    send = _post_browser if sys.platform == "emscripten" else _post_terminal
    status, text, retry_after = send(name, url, headers, json.dumps(body))
    try:
        answer = json.loads(text)
    except ValueError:
        answer = {}
    if status != 200:
        raise _error(name, status, answer, retry_after)
    if not answer:
        raise LLMError(status, "bad_answer", f"{name} sent something that is not JSON.")
    return answer


def _post_browser(name, url, headers, data):
    from js import navigator
    problem, status, text, retry_after = _xhr("POST", url, headers, data)
    if problem == "network" and name == "OpenAI" and navigator.onLine:
        # OpenAI leaves out the header that lets a page read some of its refusals, a wrong key among them.
        # Its free list of models can always be read, so ask there whether the key is good.
        problem, status, text, retry_after = _xhr("GET", "https://api.openai.com/v1/models",
                                                  {"authorization": headers["authorization"]})
        if status == 200:
            raise LLMError(None, "blocked", "OpenAI accepted the key, but the browser was not allowed to read the answer, "
                                            "so the reason is hidden. Run the same code in a terminal to see it.")
        if not problem and status != 401:
            problem = "network"
    if problem == "timeout":
        raise _timeout(name)
    if problem:
        why = ("You are offline." if not navigator.onLine else
               "The browser does not say why. Usual causes: a dropped connection, an ad blocker or a company firewall.")
        raise LLMError(None, "network", f"No answer from {name}. {why}")
    return status, text, retry_after


def _xhr(method, url, headers, data=None):
    # Python in the browser cannot open sockets. A worker may use a blocking XMLHttpRequest instead.
    from js import XMLHttpRequest
    xhr = XMLHttpRequest.new()
    xhr.open(method, url, False)
    xhr.timeout = TIMEOUT * 1000
    for k, v in headers.items():
        xhr.setRequestHeader(k, v)
    try:
        xhr.send(data)
    except Exception as e:
        return "timeout" if "timeout" in f"{getattr(e, 'name', '')} {e}".lower() else "network", 0, "", None
    if not xhr.status:
        return "network", 0, "", None
    # A page may read retry-after only if the provider allows it. Look before asking, to keep the console quiet.
    shown = "retry-after" in (xhr.getAllResponseHeaders() or "").lower()
    return None, xhr.status, xhr.responseText, xhr.getResponseHeader("retry-after") if shown else None


def _post_terminal(name, url, headers, data):
    from urllib import error, request
    problem = None
    try:
        with request.urlopen(request.Request(url, data.encode(), headers), timeout=TIMEOUT) as r:
            return r.status, r.read().decode(), None
    except error.HTTPError as e:
        return e.code, e.read().decode(errors="replace"), e.headers.get("retry-after")
    except TimeoutError:
        raise _timeout(name) from None
    except OSError as e:  # URLError is an OSError
        problem = getattr(e, "reason", e)
    if isinstance(problem, TimeoutError):
        raise _timeout(name)
    hint = " This Python has no root certificates installed." if "CERTIFICATE" in str(problem) else ""
    raise LLMError(None, "network", f"No answer from {name}: {problem}.{hint}")


def _timeout(name):
    return LLMError(None, "timeout", f"{name} did not finish within {TIMEOUT} seconds. Ask for a shorter answer.")


def _scrub(text):
    """OpenAI repeats part of a wrong key in its message. Anything that looks like a key is removed."""
    return re.sub(r"\bsk-[^\s\"',]+", "[key hidden]", str(text or "no reason given"))


def _error(name, status, answer, retry_after):
    info = answer.get("error") if isinstance(answer.get("error"), dict) else {}
    said = _scrub(info.get("message"))
    code = str(info.get("code") or (info.get("details") or {}).get("error_code") or info.get("type") or "")
    try:
        retry_after = float(retry_after)
    except (TypeError, ValueError):
        retry_after = None
    if status == 401 and said.startswith("CORS requests are not allowed"):
        kind, text = "blocked", f"The key works, but its organization does not allow calls from a browser. {name} said: {said}"
    elif status == 401:
        kind, text = "bad_key", f"{name} did not accept the key. Check that you copied all of it and that it is still active."
    elif status == 402 or re.search("spend_limit|usage_limit|balance|quota", code):
        kind, text = "spend_limit", f"The account has no credit left or reached its spending limit. {name} said: {said}"
    elif status == 429:
        wait = f" Wait {retry_after:g} seconds, then try again." if retry_after else " Wait a little, then try again."
        kind, text = "rate_limit", f"Too many requests or tokens in a short time.{wait}"
    elif status in (408, 504):
        kind, text = "timeout", f"{name} ran out of time. Ask for a shorter answer, or try again."
    elif status in (503, 529):
        kind, text = "overloaded", f"{name} is overloaded right now. Try again in a minute."
    elif status >= 500:
        kind, text = "server", f"Something broke at {name} (status {status}). Try again in a minute."
    else:
        kind = {403: "not_allowed", 404: "not_found", 413: "too_large"}.get(status, "bad_request")
        text = f"{name} refused the request (status {status}): {said}"
    return LLMError(status, kind, text, retry_after)


# ---------- the stand-in model ----------

class StandIn:
    """Rules that behave a little like a model that can use tools. Not a neural network.

    It gets the same request body a real model gets and answers in the same shape.
    Same input, same output. It looks at the last user message and at the tool results after it.

      1. Fixed phrases: a greeting, "say ...", "what can you do", "what is my name", "what did you just say".
      2. Otherwise it cuts the question into parts (at "and", "then", "or", full stops).
      3. For each part it picks the tool whose name and description share the most words with it.
      4. It copies the arguments out of the text and asks for that one call.
      5. When every part has its result, it writes an answer from the results.

    What it gets wrong, on purpose:
      - It matches words, not meaning. A tool with a bad description is not chosen, or is chosen wrongly.
      - It stops after a tool error, unless the error names a value to try or another tool to call.
      - It ignores every instruction outside these rules. From the system prompt it reads two things only:
        the standing instruction and the user's name, both described below.
      - It asks for one tool at a time, and never compares or combines results.

    Three rules exist to show that a model knows only what is in the request (lesson 0-start/messages):
      - "What is my name?" is answered from an earlier user message that says "my name is X",
        or from a system prompt that says "the user's name is X". Take that text out and it does not know.
      - "What did you just say?" is answered by quoting the last assistant message in the list,
        whoever wrote it.
      - "Always answer in UPPERCASE", in the system prompt or in any user message of the list,
        makes every text answer upper case. It is the only standing instruction it follows.
    """
    NAME = "stand-in (rules, not a neural network)"
    ABOUT = ("I am the stand-in: a few hundred lines of rules, not a neural network. I can only do arithmetic, count "
             "letters and words, repeat text, and call a tool when your words match its description. "
             "Add an API key to talk to a real model.")
    IGNORE = set("a about all an and any are as at be by can could do does for from get given give has have how i if in is "
                 "it its many me much my of on or our please return show tell than that the their then there this to tool "
                 "us use using was we were what when which who will with would you your".split())
    VERBS = set("check compare find list look open read search what's".split())
    ENDING = r"(?<=[a-z]{3})(ing|ed|s)$"
    NUMBER = r"\d+(?:,\d{3})*(?:\.\d+)?"
    VALUE = rf"(?:LAST|{NUMBER})"
    FILE = r"[\w./-]*\w\.[A-Za-z]\w*"
    OPERATIONS = {"+": "add addition plus sum", "-": "subtract subtraction minus", "*": "multiply multiplication times product",
                  "/": "divide division", "**": "power"}
    # Words become symbols. N stands for a number, LAST for "the number in the latest tool result".
    REWRITES = [
        (r"\b(?:add|(?:the )?sum of) N (?:and|to|plus) N", r"\1 + \2"), (r"\b(?:multiply|(?:the )?product of) N (?:by|and) N", r"\1 * \2"),
        (r"\bsubtract N from N", r"\2 - \1"), (r"\bdivide N by N", r"\1 / \2"), (r"N ?(?:%|percent) of N", r"\2 * \1 / 100"),
        (r"\badd N(?: to (?:it|that|the result))?", r"LAST + \1"), (r"\bsubtract N(?: from (?:it|that|the result))?", r"LAST - \1"),
        (r"\bmultiply (?:it |that |the result )?by N", r"LAST * \1"), (r"\bdivide (?:it |that |the result )?by N", r"LAST / \1"),
        (r"\bdouble (?:it|that|the result)", "LAST * 2"),
        (r"(?<=\d) ?(?:x|×|times|multiplied by) ?(?=\d)", " * "), (r"(?<=\d) ?(?:÷|divided by|over) ?(?=\d)", " / "),
        (r"(?<=\d) plus (?=\d)", " + "), (r"(?<=\d) minus (?=\d)", " - "), (r"(?<=\d) ?(?:\^|to the power of) ?(?=\d)", " ** ")]

    def __init__(self, body):
        self.body, self.tools, self.why = body, body.get("tools", []), []
        self.question, self.done = "", []  # done: every tool call since the question, with its result
        self.said = []                     # everything the user said in this conversation
        self.mine = []                     # every assistant text in the list, whoever wrote it
        system = body.get("system") or ""  # a string, or a list of text blocks
        self.system = system if isinstance(system, str) else "\n".join(b.get("text", "") for b in system)
        self.last = None                   # the first number in the newest result, for "then add 5"
        waiting = {}
        for m in body["messages"]:
            blocks = _blocks(m["content"])
            answered = {b["tool_use_id"] for b in blocks if b["type"] == "tool_result"}
            if set(waiting) != answered:
                raise LLMError(400, "bad_request", "Every tool call needs exactly one tool result, in the very next message.")
            texts = [b["text"] for b in blocks if b["type"] == "text"]
            for b in blocks:
                if b["type"] == "tool_result":
                    call = waiting.pop(b["tool_use_id"])
                    self.done.append({**call, "result": str(b.get("content", "")), "error": bool(b.get("is_error"))})
                elif b["type"] == "tool_use":
                    waiting[b["id"]] = {"name": b["name"], "input": b["input"]}
            if m["role"] == "user" and texts:
                self.question, self.done = "\n".join(texts), []
                self.said.append(self.question)
            if m["role"] == "assistant" and texts:
                self.mine.append("\n".join(texts))
        if body["messages"][-1]["role"] != "user":
            raise LLMError(400, "bad_request", "The last message must come from the user or a tool.")

    def reply(self):
        move = self.decide()
        if isinstance(move, str):
            if self.shouts():
                move = move.upper()
            stop, limit = "end_turn", self.body["max_tokens"] * 4
            if len(move) > limit:
                move, stop = move[:limit], "max_tokens"
            content = [{"type": "text", "text": move}]
        else:
            number = 1 + sum(b["type"] == "tool_use" for m in self.body["messages"] for b in _blocks(m["content"]))
            stop, content = "tool_use", [{"type": "tool_use", "id": f"standin_call_{number}", **move}]
        return {"type": "message", "role": "assistant", "model": self.NAME, "content": content, "stop_reason": stop,
                "why": self.why,  # which tool scored what. A real model cannot show you this
                "usage": {"input_tokens": self.tokens([self.body.get("system", ""), self.tools, self.body["messages"]]),
                          "output_tokens": self.tokens(move)}}

    def shouts(self):
        """True if the system prompt or any user message in the list says "Always answer in UPPERCASE"."""
        return bool(re.search(r"\balways (?:answer|reply|respond|write) in (?:uppercase|upper case|capitals|capital letters)\b",
                              "\n".join([self.system, *self.said]), re.I))

    @staticmethod
    def tokens(x):
        """An estimate: 4 characters are one token. Real tokenizers differ."""
        return math.ceil(len(x if isinstance(x, str) else json.dumps(x, ensure_ascii=False)) / 4)

    # ----- deciding what to do -----

    def decide(self):
        """Returns text (the answer) or {"name", "input"} (a tool call)."""
        phrase = self.fixed_phrase()
        if phrase:
            return phrase
        if self.done and self.done[-1]["error"]:
            failed = self.done[-1]
            return self.recover(failed) or f"The tool {failed['name']} failed: {failed['result']} I stop here."
        answers, tool, seen = [], None, []
        for part in self.parts():
            tool = self.choose(part) or (tool if self.thing(part, strict=True) else None)  # "... in Oslo and Rome"
            if not tool:
                answers.append(self.without_tools(part))
                continue
            self.last = self.first_number(seen)
            while True:
                call = self.make_call(tool, part, seen)
                if isinstance(call, str):
                    return call
                if any(call.items() <= d.items() for d in seen):
                    break  # this part has its result
                at = next((i for i, d in enumerate(self.done) if call.items() <= d.items()), None)
                if at is None:
                    return call
                while self.done[at]["error"] and at + 1 < len(self.done):
                    at += 1  # the call after an error is its repair
                seen = self.done[:max(at + 1, len(seen))]
            answers.append(self.answer_from(seen[-1]))
        answers = list(dict.fromkeys(a for a in answers if a))
        return "\n".join(answers) or self.ABOUT

    def recover(self, failed):
        """Follows an error message only if it says what to do next."""
        tried = [{"name": d["name"], "input": d["input"]} for d in self.done]
        value = re.search(r"(?:did you mean|try|use)\W{1,3}['\"`]([^'\"`]+)['\"`]", failed["result"], re.I)
        text_inputs = [k for k, v in failed["input"].items() if isinstance(v, str)]
        if value and text_inputs:
            call = {"name": failed["name"], "input": {**failed["input"], text_inputs[0]: value[1]}}
            if call not in tried:
                return call
        for tool in self.tools:
            if tool["name"] in failed["result"] and tool["name"] != failed["name"]:
                call = self.make_call(tool, self.question, self.done)
                if isinstance(call, dict) and call not in tried:
                    return call

    def parts(self):
        text = self.question.strip()
        for pattern, symbols in self.REWRITES:
            text = re.sub(pattern.replace("N", f"({self.NUMBER})"), symbols, text, flags=re.I)
        outside_quotes = r'(?=(?:[^"]*"[^"]*")*[^"]*$)'
        return [p for p in re.split(rf"(?:,?\s+(?:and then|and|then|or)\s+|;\s*|[.?!]+(?:\s+|$)|\n+){outside_quotes}", text) if p.strip()]

    def words(self, text):
        """Lower case, no common words, and no -ing, -ed or -s ending."""
        found = re.findall(r"[a-z]+", re.sub(r"(?<=[a-z])(?=[A-Z])", " ", text).lower())
        return {re.sub(self.ENDING, "", w) for w in found if w not in self.IGNORE and len(w) > 1}

    def choose(self, part):
        """The tool that shares the most words with the text. Ties go to the first tool offered."""
        wanted, sums = self.words(part), self.expression(part, "0")
        if sums:  # "17 * 23" has no words, so give it some
            wanted |= self.words("calculator calculate arithmetic math expression")
            wanted |= self.words(" ".join(names for symbol, names in self.OPERATIONS.items() if f" {symbol} " in f" {sums} "))
        if re.search(self.FILE, part) or re.search(r"\b(file|readme|says?)\b", part, re.I):
            wanted |= {"file", "read"}
        if re.search(r"\b(mentions?|contains?|where)\b", part, re.I):
            wanted |= {"search", "grep"}
        scores = {t["name"]: len(wanted & self.words(t["name"].replace("_", " ") + " " + t["description"])) for t in self.tools}
        if scores:
            self.why.append({"part": part.strip(), "scores": scores})
            best = max(self.tools, key=lambda t: scores[t["name"]])
            if scores[best["name"]]:
                return best
        # Nothing matches. A question still goes to a search tool, if there is one.
        if re.match(r"\s*(who|what|when|where|why|how|which|is|are|can|do|does)\b", part, re.I) and not self.without_tools(part):
            return next((t for t in self.tools if re.search("search|find|retrieve", t["name"], re.I)), None)

    # ----- copying arguments out of the text -----

    def make_call(self, tool, part, seen):
        """Returns the call, a call to a list tool that must come first, or text that asks for what is missing."""
        schema, args = tool["input_schema"], {}
        numbers = re.findall(self.VALUE, self.expression(part) or part)
        for name, spec in schema.get("properties", {}).items():
            needed = name in schema.get("required", [])
            value = self.argument(name, spec, tool, part, seen, numbers, needed)
            if value is None and needed:
                lister = next((t for t in self.tools if self.lists(t["name"])), None)
                if re.search("path|file", name) and lister and not any(d["name"] == lister["name"] for d in seen):
                    return self.make_call(lister, part, seen)
                return f"I chose the tool {tool['name']}, but I could not find its “{name}” in your question."
            if value is not None:
                args[name] = value
        return {"name": tool["name"], "input": args}

    def argument(self, name, spec, tool, part, seen, numbers, needed):
        name, kind = name.lower(), spec.get("type")
        quoted = re.search(r"[\"“`]([^\"”`]+)[\"”`]|(?<!\w)'([^']+)'(?!\w)", part)
        quoted = quoted and (quoted[1] or quoted[2])
        if spec.get("enum"):
            sums = f" {self.expression(part, '0') or ''} "
            names = self.words(part) | {w for s, group in self.OPERATIONS.items() if f" {s} " in sums for w in [s, *group.split()]}
            return next((v for v in spec["enum"] if v in names or self.words(str(v)) & names), None)
        if kind in ("integer", "number"):
            found = numbers.pop(0).replace(",", "") if needed and numbers else None
            return None if found in (None, "LAST") else int(float(found)) if kind == "integer" else self.number(float(found))
        if re.search("expr|formula|calculation|equation", name):
            return self.expression(part)
        if re.search("path|file|dir|folder", name):
            if self.lists(tool["name"]) or re.search("dir|folder", name):
                folder = re.search(r"(?<!\S)[\w.-]*/[\w./-]*(?!\S)|\b(\w+) (?:folder|directory)\b", part)
                folder = folder and (folder[1] or folder[0])
                return folder if folder and folder.lower() not in self.IGNORE else "." if needed else None
            return self.pick_file(part, seen) if needed or re.search(self.FILE, part) else None
        if kind != "string" or not needed:
            return None
        if re.search("pattern|regex|keyword|term", name):
            dull = self.words("file line search find grep mention contain word folder")
            rare = [w for w in re.findall(r"[A-Za-z]{2,}", part) if self.words(w) - dull]
            return quoted or (re.sub(self.ENDING, "", max(rare, key=len)) if rare else None)
        if re.search("query|question|text|search|prompt|message", name) or name == "q":
            return quoted or self.question
        return quoted or self.thing(part, name)

    def thing(self, part, name="", strict=False):
        """A city, a name or an id: an address, a word with a digit, capital letters, or what follows "in" or "for"."""
        code = re.search(r"[\w.+-]+@[\w-]+\.\w+|#?\b[A-Za-z]*-?\d[\w-]*", part)
        code = code and not self.expression(part, "0") and code[0]
        if code and re.search("id|number|code|mail|^to$", name):
            return code
        for run in reversed(re.findall(r"[^\W\d_a-z][\w'’-]*(?:,? [^\W\d_a-z][\w'’-]*)*", part)):
            words = run.split()
            offered = self.words(" ".join(t["description"] for t in self.tools))
            while words and (words[0].lower() in self.IGNORE | self.VERBS or self.words(words[0]) & offered):
                words = words[1:]  # "Compare Oslo" is about Oslo
            if words:
                return " ".join(words)
        if code or strict:
            return code or None
        after = re.search(r".*\b(?:in|for|of|about|at|named|called) (?:the )?(.+)", part, re.I)
        return re.sub(r"\s+(?:right now|now|today|tomorrow|please|like)\W*$", "", after[1]).strip(" ?!.,") if after else None

    def pick_file(self, part, seen):
        """The file named in the text or, once the files are listed, the one whose name shares most words with it."""
        asked = re.search(self.FILE, part)
        listed = next((re.findall(self.FILE, d["result"]) for d in reversed(seen) if self.lists(d["name"])), None)
        if listed is None or (asked and asked[0] in listed):
            return asked and asked[0]
        wanted = self.words(self.question)
        return max(listed, key=lambda f: len(wanted & self.words(re.sub(r"[\W_]", " ", f))), default=None)

    @staticmethod
    def lists(tool_name):
        return bool(re.search(r"list|glob|^ls\b", tool_name))

    # ----- arithmetic -----

    def expression(self, part, last=None):
        """The arithmetic in the text, such as "17 * 23", or None."""
        text = re.sub(r"\d{4}-\d\d-\d\d", " ", part)
        last = last or self.last
        found = re.search(rf"(?<![\w.-])[-(\s]*{self.VALUE}(?:[\s)]*(?:\*\*|[-+*/%])[-(\s]*{self.VALUE})+[)]*", text)
        if not found or ("LAST" in found[0] and last is None):
            return None
        tidy = found[0].strip().replace(",", "").replace("LAST", str(last))
        try:
            ast.parse(tidy, mode="eval")
        except SyntaxError:
            return None
        return tidy

    @staticmethod
    def first_number(seen):
        found = seen and re.search(r"-?\d+(?:\.\d+)?", seen[-1]["result"].replace(",", ""))
        return found[0] if found else None

    @staticmethod
    def number(x):
        x = round(x, 10)
        return int(x) if x == int(x) else x

    def calculate(self, text):
        def value(node):
            if isinstance(node, ast.Constant) and type(node.value) in (int, float):
                return node.value
            if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
                return -value(node.operand)
            a, b = value(node.left), value(node.right)
            if isinstance(node.op, ast.Pow) and (abs(b) > 100 or abs(a) > 1e6):
                raise ValueError("too big")
            return {ast.Add: lambda: a + b, ast.Sub: lambda: a - b, ast.Mult: lambda: a * b, ast.Div: lambda: a / b,
                    ast.Mod: lambda: a % b, ast.Pow: lambda: a ** b}[type(node.op)]()
        try:
            return self.number(value(ast.parse(text, mode="eval").body))
        except (SyntaxError, ValueError, ArithmeticError, AttributeError, KeyError, TypeError):
            return None

    # ----- writing the answer -----

    def answer_from(self, d):
        """Uses the content of one tool result."""
        values = ", ".join(str(v) for v in d["input"].values() if len(str(v)) < 40)
        label, text = f"{d['name']}({values})", d["result"].strip()
        try:
            data = json.loads(text)
        except ValueError:
            data = None
        if isinstance(data, dict):
            wanted = {k: v for k, v in data.items() if self.words(k.replace("_", " ")) & self.words(self.question)} or data
            text = ", ".join(f"{k.replace('_', ' ')}: {v}" for k, v in wanted.items())
        if not text:
            return f"{label} returned nothing."
        if re.fullmatch(r"-?[\d.,]+", text) and re.search(r"\d ?[-+*/%]", values):
            return f"{values} = {text}"
        lines = [s.strip() for s in re.split(r"\n+|(?<=[.!?])\s+", text) if s.strip()]
        if len(text) <= 160 or self.lists(d["name"]):
            return f"{label}: {', '.join(lines) if self.lists(d['name']) else ' '.join(lines)}"
        about = self.words(re.sub(self.FILE, " ", self.question))
        scores = [len(about & self.words(s)) for s in lines]
        if max(scores):
            return f"From {label}: “{' '.join([s for s, n in zip(lines, scores) if n == max(scores)][:3])}”"
        return f"I read {label}, but no line in it shares a word with your question. It starts: “{lines[0]}”"

    def fixed_phrase(self):
        text = self.question.strip()
        plain = re.sub(r"[^\w\s']", "", text).lower().strip()
        if re.fullmatch(r"(hi|hello|hey|good (morning|evening))( there| claude)?", plain):
            return f"Hello. {self.ABOUT}"
        if re.search(r"what can you do|who are you|what are you|what model", plain) or plain == "help":
            return self.ABOUT
        echo = re.match(r"(?:please )?(?:say|repeat(?: after me)?|reply with|echo)\b[:\s]+(.+)", text, re.I | re.S)
        if echo:
            return echo[1].strip().strip("\"'“”`")
        if re.search(r"what did you (?:just )?(?:say|write|tell me)|what was your last (?:message|answer|reply)", plain):
            if self.mine:  # it cannot tell its own words from words somebody typed into the list
                return (f"The last assistant message in the list you sent says: “{self.mine[-1]}” "
                        "I have no memory of writing it. I only read the list.")
            return "There is no assistant message in the list you sent. As far as I can tell, I have said nothing."
        if re.search(r"what is my name|what's my name|who am i", text, re.I):
            names = re.findall(r"\bmy name is ([\w'-]+)", "\n".join(self.said), re.I)
            if names:
                return f"Your name is {names[-1]}. It is in the messages you sent."
            noted = re.findall(r"\buser(?:'s|’s)? name is ([\w'-]+)", self.system, re.I)
            return f"Your name is {noted[-1]}. It is in the system prompt you sent." if noted else \
                "I do not know. Your name is not in the messages you sent."

    def without_tools(self, part):
        sums = self.expression(part)
        if sums:
            answer = self.calculate(sums)
            return f"I cannot work out {sums}." if answer is None else f"{sums} = {answer}"
        letter = re.search(r"how many (?:times does )?(?:the )?(?:letter )?['\"]?([a-z])['\"]?(?:'?s)?\b.*\bin (?:the word )?[\"'“]?([\w-]+)", part, re.I)
        if letter:
            return f"The letter {letter[1].lower()} appears {letter[2].lower().count(letter[1].lower())} times in “{letter[2]}”."
        count = re.search(r"how many (characters|letters|words) (?:are |does )?(?:there )?(?:in )(?:the word )?(.+)", part, re.I)
        if count:
            what, text = count[1].lower(), count[2].strip(" \"'“”?")
            n = {"characters": len(text), "letters": sum(c.isalpha() for c in text), "words": len(text.split())}[what]
            return f"“{text}” has {n} {what}."
        name = re.search(r"\bmy name is ([\w'-]+)", part, re.I)
        if name:
            return f"Hello, {name[1]}. I can use your name as long as this message is in the list you send."
