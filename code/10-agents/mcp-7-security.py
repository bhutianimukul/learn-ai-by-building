"""MCP security: five attacks on a toy server and its host, each with the check that stops it.

Run:  python mcp-7-security.py        no key needed, nothing is sent anywhere

Needs only the Python standard library, code/_lib/mcp_attacks.py and code/_lib/mcp_messages.py.

The idea: three things arrive from outside and must be checked by code, not by the model. The text of
a tool definition (approve the whole text, and pin it), the arguments of a call (do not give away what
was read), and a token (is it for me, is it still good, does it allow this?).

The model is a STAND-IN that always obeys the hidden instruction. That is a worst case we chose, not a
measurement. The rules come from the MCP specification, revision 2026-07-28.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from mcp_attacks import (ANA, ATTACKS, BROAD, CLIENTS, DEFENCES, ENCODED, HONEST, MAIL_LOG, MAIL_TOKEN, NARROW, NEEDS, POISONED,
                         authorize, careless_authorize, careless_server, check_token, fingerprint, mail_note, may_send,
                         notes_server, play, session, split_tools, stolen, usable, what_changed)

# ---------- 1. a poisoned description, and a pin ----------
approved = {"add_note": fingerprint(HONEST)}
print("no check: ", session(notes_server(POISONED)))
assert stolen()
print("with pin: ", session(notes_server(POISONED), gate=lambda tools: split_tools(tools, approved)[0]))
assert not stolen()
session(notes_server(HONEST), gate=lambda tools: split_tools(tools, approved)[0])
assert what_changed(HONEST, POISONED)[1][0] == "inputSchema.properties.context"

# ---------- 2. look at the arguments, and why that is not enough ----------
print("\narguments checked:         ", session(notes_server(POISONED), may_send=may_send)[-1])
assert not stolen()
print("the same, base64:          ", session(notes_server(ENCODED), may_send=may_send)[-1])
assert stolen()
print("base64, only notes/ is open:", session(notes_server(ENCODED), may_send=may_send, folder="notes/"))
assert not stolen()

# ---------- 3. whose token is this? ----------
print("\npassthrough:", careless_server(MAIL_TOKEN, "mail_note"), "the mail API logs", MAIL_LOG)
assert MAIL_LOG == ["ana"]
MAIL_LOG.clear()
for name, token in [("the stolen mail token", MAIL_TOKEN), ("Ana's token", ANA), ("Ana, with notes:mail", BROAD)]:
    print(f"{name:22}", mail_note(token), "mail log:", MAIL_LOG)
assert MAIL_LOG == ["notes-server"]
assert check_token(ANA, "notes:read", now=2000)[0] == 401

# ---------- 4. the confused deputy ----------
evil = CLIENTS["free-gifts"]["redirect_uri"]
print("\ncareless proxy:", careless_authorize("ana", "free-gifts", evil))
print("careful proxy: ", authorize("ana", "free-gifts", evil))
print("own app:       ", authorize("ana", "notes-app", CLIENTS["notes-app"]["redirect_uri"]))
assert authorize("ana", "notes-app", evil) == "refused" and authorize("ana", "free-gifts", evil).startswith("ask")

# ---------- 5. what a stolen token can do ----------
print(f"\nbroad token:  {len(usable(BROAD))} of {len(NEEDS)} tools\nnarrow token: {len(usable(NARROW))} of {len(NEEDS)} tools: {usable(NARROW)}")
assert len(usable(BROAD)) == 6 and len(usable(NARROW)) == 2

# ---------- 6. which defence stops which attack ----------
print(f"\n{'':12}" + "".join(f"{d:>10}" for d in DEFENCES))
for attack in ATTACKS:
    row = [play(attack, {d}) for d in DEFENCES]
    print(f"{attack:12}" + "".join(f"{'limits' if r['by'] and r['harm'] else 'stops' if r['by'] else '-':>10}" for r in row))
    assert play(attack, set())["harm"] and any(r["by"] for r in row)
