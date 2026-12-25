"""Check code/_lib/llm.py without a network: Claude's private reasoning goes back only while its history is unchanged.

    python3 tools/check_llm.py
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "code" / "_lib"))
import llm  # noqa: E402

sent=[]; n=[0]
def post(provider,url,headers,body):
    sent.append(body); n[0]+=1
    return {"id":"m","type":"message","role":"assistant","model":body["model"],"stop_reason":"end_turn","usage":{"input_tokens":1,"output_tokens":1},
      "content":[{"type":"thinking","thinking":"","signature":f"sig{n[0]}"},{"type":"text","text":f"answer {n[0]}"}]}
llm._post=post
def kinds(): return [[b["type"] for b in m["content"]] if isinstance(m["content"],list) else m["content"] for m in sent[-1]["messages"] if m["role"]=="assistant"]
msgs=[]
def say(t, system="S"):
    msgs.append({"role":"user","content":t}); r=llm.chat(msgs,system=system,provider="anthropic"); msgs.append(r["message"]); return kinds()
T=["thinking","text"]
assert say("a")==[] and say("b")==[T] and say("c")==[T,T]          # untouched history: reasoning goes back
del msgs[:2]
assert say("d")==[["text"],["text"]]                                 # oldest turn cut: kept turns lose theirs
assert say("e")==[["text"],["text"],T]                               # the reply written after the cut keeps its own
assert say("f","S2")==[["text"]]*4                                   # system prompt changed
saved=json.loads(json.dumps(msgs)); msgs[:]=saved
assert say("g","S2")[-1]==T                                          # survives saving as JSON
msgs[:]=[{"role":"user","content":"x"},{"role":"assistant","content":[]}]; say("y"); assert sent[-1]["messages"][1]["content"]=="(no text)"
r=llm.chat([{"role":"user","content":"hello"}],provider="standin"); assert "original" not in r["message"]
print("ok")
