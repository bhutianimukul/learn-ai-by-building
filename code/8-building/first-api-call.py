"""Your first API call: build the request, read every field of the reply, wrap it safely.

Run:  python first-api-call.py
Needs only the Python standard library.

With no API key this talks to the stand-in in code/_lib/llm.py: a few hundred
lines of rules, not a neural network. It takes the same request body a real
model takes and answers in the same JSON shape, so the code below does not
change. It cannot show a network error, a refusal or real token counts.

Set ANTHROPIC_API_KEY in the environment and the same code calls Claude Haiku
5.5 instead: about ten small requests, each capped at 200 output tokens, far
under one cent at the prices of December 2026. Set a spending limit first.
The makers of this course ran it with the stand-in only, never with a real key.
The key is read from the environment by llm.py. It is never in this file.

The facts this file shows:
  1. A request body is a dict: model, max_tokens, messages.
  2. The reply is a dict. The text is one field. stop_reason says whether to use it.
  3. ask() checks the status (an exception), then the stop reason, then returns the text.
  4. One log line per call, with no key and no user text in it.
  5. A cut-off reply can read as a complete sentence.
  6. A request the API refuses returns no reply at all.
  7. OpenAI's Responses API signals the same four outcomes in three places.
  8. The worst case of a call is known before you send it.
"""
import json
import re
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from llm import LLMError, chat  # keys: ANTHROPIC_API_KEY, OPENAI_API_KEY

MODEL = "claude-haiku-5-5"


# ---------------------------------------------------------------------------
# The call. One POST, in Anthropic's format. The lesson's "Inside send()" does
# the same job with urllib and nothing else. This one goes through chat() in
# llm.py, which with a real key sets the model to Claude Haiku 5.5 and adds
# "output_config": {"effort": "low"} to the body.
# ---------------------------------------------------------------------------

def send(body):
    """Posts one request body and returns the response JSON as a dict.

    With an Anthropic key it is a real HTTPS request to the cheapest model,
    whatever body["model"] says, so a typo cannot cost money. Without a key
    the stand-in answers. A failed request raises LLMError.
    """
    for field in ("model", "max_tokens", "messages"):
        if field not in body:
            raise ValueError(f'the body has no "{field}"')
    if isinstance(body["max_tokens"], bool) or not isinstance(body["max_tokens"], int) or body["max_tokens"] < 1:
        raise ValueError('"max_tokens" must be a whole number, 1 or more')
    extra = dict(system=body.get("system"), tools=body.get("tools"), max_tokens=body["max_tokens"])
    try:
        reply = chat(body["messages"], provider="anthropic", **extra)
    except LLMError as e:
        if e.kind != "no_key":
            raise
        reply = chat(body["messages"], provider="standin", **extra)
    return reply["raw"]


# ---------------------------------------------------------------------------
# Reading a reply. Stop reason first, text second.
# ---------------------------------------------------------------------------

def text_of(response):
    """All the text blocks, joined. Never content[0]: the first block may not be text."""
    return "".join(block["text"] for block in response["content"] if block["type"] == "text")


def read_reply(response):
    reason = response["stop_reason"]
    if reason == "end_turn":
        return {"ok": True, "why": "finished", "text": text_of(response)}
    if reason == "max_tokens":
        return {"ok": False, "why": "cut off", "text": text_of(response)}
    if reason == "refusal":
        return {"ok": False, "why": "refused", "text": ""}  # a partial text must not be passed on
    if reason == "tool_use":
        return {"ok": False, "why": "wants a tool", "text": ""}
    # An allow-list: vendors add stop reasons, and one we do not know is not a finished answer.
    return {"ok": False, "why": reason, "text": ""}


class AskError(Exception):
    """There is no answer the caller can use. The message says why."""


def ask(question, max_tokens=200, system=None):
    body = {"model": MODEL, "max_tokens": max_tokens, "messages": [{"role": "user", "content": question}]}
    if system:
        body["system"] = system
    try:
        response = send(body)
    except LLMError as e:  # the request failed: there is no reply to read
        raise AskError(f"the request failed ({e.kind}, status {e.status}): {e.message}") from e
    result = read_reply(response)
    usage = response["usage"]
    if not result["ok"]:  # a reply came back, and it is not a finished answer
        raise AskError(f"no usable answer: {result['why']} after {usage['output_tokens']} output tokens (limit {max_tokens})")
    return {"text": result["text"], "usage": usage, "stop_reason": response["stop_reason"], "model": response["model"]}


# ---------------------------------------------------------------------------
# Logging. What on-call needs, and nothing that must stay private.
# ---------------------------------------------------------------------------

SECRET = re.compile(r"sk-[A-Za-z0-9_-]{8,}|Bearer\s+\S+")


def redact(text):
    """A safety net: replaces anything that looks like a key. The real rule is to keep keys out of strings."""
    return SECRET.sub("[key hidden]", str(text))


def log_line(question, result=None, error=None, ms=0):
    event = {"event": "model_call", "ok": error is None, "ms": ms,
             "question_chars": len(question)}  # the size of the prompt, never its words
    if result:
        event["model"] = result["model"]
        event["stop_reason"] = result["stop_reason"]
        event["input_tokens"] = result["usage"]["input_tokens"]
        event["output_tokens"] = result["usage"]["output_tokens"]
    if error:
        event["error"] = redact(error)
    return json.dumps(event)


def logged_ask(question, **options):
    start = time.monotonic()
    try:
        result = ask(question, **options)
    except AskError as e:
        print(log_line(question, error=e, ms=round((time.monotonic() - start) * 1000)))
        raise
    print(log_line(question, result=result, ms=round((time.monotonic() - start) * 1000)))
    return result


# ---------------------------------------------------------------------------
# The same four outcomes in OpenAI's Responses API, which has no stop_reason field.
# ---------------------------------------------------------------------------

def outcome(response):
    if response["status"] == "incomplete":
        reason = response["incomplete_details"]["reason"]
        return {"max_output_tokens": "cut off", "content_filter": "refused"}.get(reason, reason)
    if response["status"] != "completed":
        return response["status"]
    kinds = [item["type"] for item in response["output"]]
    parts = [part["type"] for item in response["output"] if item["type"] == "message" for part in item["content"]]
    if "refusal" in parts:  # status is still "completed"
        return "refused"
    return "wants a tool" if "function_call" in kinds else "finished"


# ---------------------------------------------------------------------------
# A spending cap in your own code: refuse a call whose worst case would go over.
# ---------------------------------------------------------------------------

class Budget:
    """Tracks spend in US dollars. Prices are per million tokens."""

    def __init__(self, limit_usd, price_in, price_out):
        self.limit, self.price_in, self.price_out = limit_usd, price_in, price_out
        self.spent = 0.0

    def worst_case(self, input_tokens, max_tokens):
        return (input_tokens * self.price_in + max_tokens * self.price_out) / 1_000_000

    def allow(self, input_tokens, max_tokens):
        return self.spent + self.worst_case(input_tokens, max_tokens) <= self.limit

    def record(self, usage):
        self.spent += (usage["input_tokens"] * self.price_in + usage["output_tokens"] * self.price_out) / 1_000_000


# Two replies in the shapes Anthropic documents ("Refusals and fallback", "Handle tool calls").
REFUSAL = {
    "id": "msg_01XFDUDYJgAACzvnptvVoYEL", "type": "message", "role": "assistant", "model": "claude-opus-5-5",
    "content": [], "stop_reason": "refusal", "stop_sequence": None,
    "stop_details": {"type": "refusal", "category": "cyber",
                     "explanation": "This request was declined because it could enable cyber harm."},
    "usage": {"input_tokens": 412, "output_tokens": 0},
}
TOOL_CALL = {
    "id": "msg_01Aq9w938a90dw8q", "type": "message", "role": "assistant", "model": "claude-opus-5-6",
    "content": [
        {"type": "text", "text": "I'll check the current weather in San Francisco for you."},
        {"type": "tool_use", "id": "toolu_01A09q90qw90lq917835lq9", "name": "get_weather",
         "input": {"location": "San Francisco, CA", "unit": "celsius"}},
    ],
    "stop_reason": "tool_use",
}


def main():
    question = "Say: Tokens are the unit of cost."

    # 1. The body is a dict. Written as JSON, it is the request body.
    body = {"model": MODEL, "max_tokens": 200, "messages": [{"role": "user", "content": question}]}
    print(len(json.dumps(body)), "bytes of JSON")
    response = send(body)
    standin = response["model"].startswith("stand-in")
    print(json.dumps(response, indent=2))
    assert {"content", "stop_reason", "usage"} <= set(response)
    if standin:  # a real model's words and counts are not ours to assert
        assert text_of(response) == "Tokens are the unit of cost."
        assert response["stop_reason"] == "end_turn"
        assert response["usage"] == {"input_tokens": 19, "output_tokens": 7}

    # 2. Stop reason first. The same question under a limit of 4 tokens is cut off.
    short = send({**body, "max_tokens": 4})
    for name, r in [("limit 200", response), ("limit 4", short), ("refusal", REFUSAL), ("tool call", TOOL_CALL)]:
        print(f"{name:10}", read_reply(r))
    assert read_reply(REFUSAL) == {"ok": False, "why": "refused", "text": ""}
    assert read_reply(TOOL_CALL)["why"] == "wants a tool"
    assert read_reply({"content": [], "stop_reason": "pause_turn"})["ok"] is False  # unknown: not usable
    if standin:
        assert read_reply(short) == {"ok": False, "why": "cut off", "text": "Tokens are the u"}

    # 3. ask(): an answer, or one clear error.
    print(ask(question))
    try:
        ask(question, max_tokens=4)
    except AskError as e:
        print("AskError:", e)
        if standin:
            assert str(e) == "no usable answer: cut off after 4 output tokens (limit 4)"
    else:
        assert not standin, "the stand-in always cuts this reply at 4 tokens"

    # 4. One log line per call. No key, and none of the user's words.
    logged_ask(question)
    private = "My card number is 4111 and I want a refund."
    line = log_line(private, result={"model": "m", "stop_reason": "end_turn",
                                     "usage": {"input_tokens": 12, "output_tokens": 3}}, ms=40)
    assert "4111" not in line and json.loads(line)["input_tokens"] == 12
    fake = "sk-" + "EXAMPLE0not0a0real0key"
    line = log_line(private, error=Exception(f"401. You sent authorization: Bearer {fake}"))
    assert fake not in line and "[key hidden]" in line

    # 5. A cut-off reply that reads as a complete sentence. Only the stop reason shows it.
    refund = {"model": MODEL, "max_tokens": 6, "messages": [
        {"role": "user", "content": "Say: The refund is approved. It will not be paid until the form is signed."}]}
    cut = send(refund)
    print("\nlimit 6 :", repr(text_of(cut)), cut["stop_reason"], cut["usage"])
    whole = send({**refund, "max_tokens": 60})
    print("limit 60:", repr(text_of(whole)), whole["stop_reason"])
    if standin:
        assert text_of(cut) == "The refund is approved. " and cut["stop_reason"] == "max_tokens"
        assert cut["usage"]["output_tokens"] == 6
        assert whole["stop_reason"] == "end_turn" and text_of(whole).endswith("signed.")

    # 6. A request the API will not accept: no reply, so no stop reason. Only an error.
    bad = {"model": MODEL, "max_tokens": 200, "messages": [
        {"role": "user", "content": "Say: hello"}, {"role": "assistant", "content": "hello"}]}
    try:
        send(bad)
    except LLMError as e:
        print("\nno reply. status:", e.status, "| kind:", e.kind, "|", e.message)
        assert e.status == 400
    else:
        assert not standin, "the stand-in refuses a list that ends with the assistant"

    # 7. OpenAI's Responses API: four outcomes, read from three places.
    def message(*parts):
        return {"type": "message", "role": "assistant", "content": list(parts)}
    done = {"status": "completed", "incomplete_details": None,
            "output": [message({"type": "output_text", "text": "Lumina discovered a hidden pool."})]}
    cut_off = {"status": "incomplete", "incomplete_details": {"reason": "max_output_tokens"},
               "output": [message({"type": "output_text", "text": "Lumina discov"})]}
    refused = {"status": "completed", "incomplete_details": None,
               "output": [message({"type": "refusal", "refusal": "I can't help with that."})]}
    tool = {"status": "completed", "incomplete_details": None,
            "output": [{"type": "function_call", "call_id": "call_1", "name": "get_current_weather",
                        "arguments": "{\"location\":\"Boston, MA\"}"}]}
    got = [outcome(r) for r in (done, cut_off, refused, tool)]
    print("\nOpenAI outcomes:", got)
    assert got == ["finished", "cut off", "refused", "wants a tool"]

    # 8. A budget of a tenth of a cent at $0.10 in and $0.50 out per million tokens.
    budget = Budget(limit_usd=0.001, price_in=0.10, price_out=0.50)
    sent = 0
    while budget.allow(input_tokens=400, max_tokens=1024):
        budget.record({"input_tokens": 400, "output_tokens": 300})
        sent += 1
    print(f"budget: {sent} calls sent, ${budget.spent:.6f} spent, the next one refused")
    assert sent == 3 and abs(budget.spent - 0.00057) < 1e-12
    assert abs(budget.worst_case(400, 1024) - 0.000552) < 1e-12


if __name__ == "__main__":
    main()
