"""The requests a dedicated vector database takes, in the shape of Qdrant's REST API, answered by a stand-in.

Run:  python a-dedicated-vector-database.py            the whole lesson, with its numbers checked. Standard library only.
      python a-dedicated-vector-database.py --curl     prints the same requests as curl commands, for a real Qdrant

NO QDRANT RUNS HERE. code/_lib/tiny_qdrant.py is a stand-in: a dictionary that accepts the documented requests. The 25
documents and 30 questions are the handbook of module 9, with recorded embeddings (all-MiniLM-L6-v2, 384 numbers).
The commands of --curl follow the documentation of version 1.21.0. We did not run them.

  1. rows become points; the same upload twice
  2. a search with a filter
  3. one bit per number, and reading originals again
  4. a misspelt field, in must and in must_not, and strict mode
  5. acknowledged is not completed
  6. set payload and overwrite payload
  7. memory by the formulas of the capacity page
  8. replicas and the write consistency factor
"""
import json
import sys
from pathlib import Path
from uuid import NAMESPACE_URL, uuid4, uuid5

LIB = Path(__file__).resolve().parents[1] / "_lib"
sys.path.insert(0, str(LIB))
from tiny_qdrant import QUESTIONS, ROWS, BadRequest, TinyQdrant, embed, filled

COLLECTION = {"vectors": {"size": 384, "distance": "Cosine"}}
QUERY = "/collections/handbook/points/query"


def point_id(doc):
    return str(uuid5(NAMESPACE_URL, "handbook/" + doc))


def to_point(row):
    return {"id": point_id(row["doc"]), "vector": row["vector"], "payload": {k: v for k, v in row.items() if k != "vector"}}


def search_body(vector, team=None, limit=3):
    must = [{"key": "current", "match": {"value": True}}]
    if team:
        must.append({"key": "team", "match": {"value": team}})
    return {"query": vector, "filter": {"must": must}, "limit": limit, "with_payload": True}


def names(answer):
    return [p["payload"]["doc"] for p in answer["result"]["points"]]


def count(db, rule=None):
    return db.call("POST", "/collections/handbook/points/count", {"filter": rule or {}})["result"]["count"]


def curl():
    small = {"id": point_id("on-call"), "vector": ["... 384 numbers ..."], "payload": {"doc": "on-call", "team": "engineering", "current": True}}
    steps = [("PUT", "/collections/handbook", COLLECTION)]
    steps += [("PUT", "/collections/handbook/index?wait=true", {"field_name": f, "field_schema": s}) for f, s in (("team", "keyword"), ("current", "bool"))]
    steps += [("PUT", "/collections/handbook/points?wait=true", {"points": [small]}), ("POST", QUERY, search_body(["... 384 numbers ..."], "engineering"))]
    for method, path, body in steps:
        print(f"curl -X {method} 'http://localhost:6333{path}' -H 'Content-Type: application/json' -d '{json.dumps(body)}'\n")


def main():
    print("1. POINTS")
    for label, make in (("id from the document", to_point), ("a random id        ", lambda r: {**to_point(r), "id": str(uuid4())})):
        db = TinyQdrant()
        db.call("PUT", "/collections/handbook", COLLECTION)
        for _ in range(2):
            db.call("PUT", "/collections/handbook/points?wait=true", {"points": [make(r) for r in ROWS]})
        print(f"   {label}: uploaded twice, {count(db)} points")
        assert count(db) == (25 if make is to_point else 50)

    print("\n2. FILTERS")
    db = filled()
    ask = "How quickly must I acknowledge a page?"
    plain = db.call("POST", QUERY, {"query": embed(ask), "limit": 3, "with_payload": True})
    kept = db.call("POST", QUERY, search_body(embed(ask)))
    print("   without a filter:", [(p["payload"]["doc"], p["score"]) for p in plain["result"]["points"]])
    print("   current only:    ", [(p["payload"]["doc"], p["score"]) for p in kept["result"]["points"]])
    assert names(plain)[0] == "on-call-2025" and names(kept)[0] == "on-call"
    right = [sum(names(db.call("POST", QUERY, body(embed(q["text"]))))[0] in q["answers"] for q in QUESTIONS)
             for body in (lambda v: {"query": v, "limit": 1, "with_payload": True}, search_body)]
    print("   right document first, of 30: without", right[0], "  current only", right[1])
    assert right == [23, 24]

    print("\n3. ONE BIT A NUMBER")
    db.call("PATCH", "/collections/handbook", {"quantization_config": {"binary": {}}})
    truth = [names(db.call("POST", QUERY, {"query": embed(q["text"]), "limit": 3, "with_payload": True, "params": {"quantization": {"ignore": True}}})) for q in QUESTIONS]
    found = {}
    for rescore, over in ((False, 1), (True, 1), (True, 2), (True, 3), (True, 4)):
        params = {"quantization": {"rescore": rescore, "oversampling": over}}
        got = [names(db.call("POST", QUERY, {"query": embed(q["text"]), "limit": 3, "with_payload": True, "params": params})) for q in QUESTIONS]
        found[rescore, over] = sum(len(set(t) & set(g)) for t, g in zip(truth, got))
        print(f"   rescore {str(rescore):5} oversampling {over}: {found[rescore, over]} of 90, {db.rescored} originals read")
    print("   bytes a vector:", 384 * 4, "and", 384 // 8)
    assert list(found.values()) == [69, 69, 85, 89, 90]

    print("\n4. A MISSPELT FIELD")
    db = filled()
    rules = {"must, right": {"must": [{"key": "current", "match": {"value": True}}]},
             "must, misspelt": {"must": [{"key": "curent", "match": {"value": True}}]},
             "must_not, right": {"must_not": [{"key": "current", "match": {"value": False}}]},
             "must_not, misspelt": {"must_not": [{"key": "curent", "match": {"value": False}}]}}
    counts = [count(db, rule) for rule in rules.values()]
    print("  ", dict(zip(rules, counts)))
    assert counts == [23, 0, 23, 25]
    db.call("PUT", "/collections/handbook/index?wait=true", {"field_name": "current", "field_schema": "bool"})
    db.call("PATCH", "/collections/handbook", {"strict_mode_config": {"enabled": True, "unindexed_filtering_retrieve": False}})
    try:
        count(db, rules["must_not, misspelt"])
        raise AssertionError("strict mode let it through")
    except BadRequest as e:
        print("   strict mode, stand-in's words:", e)
    assert count(db, rules["must_not, right"]) == 23

    print("\n5. ACKNOWLEDGED")
    db = filled()
    new = {**to_point(next(r for r in ROWS if r["doc"] == "on-call")), "id": point_id("on-call-2027")}
    print("   the reply:", db.call("PUT", "/collections/handbook/points", {"points": [new]})["result"]["status"], "  points now:", count(db))
    assert count(db) == 25
    db.work()
    print("   after the background work:", count(db))
    assert count(db) == 26

    print("\n6. SET AND OVERWRITE")
    for method, word in (("POST", "set"), ("PUT", "overwrite")):
        db = filled()
        db.call(method, "/collections/handbook/points/payload?wait=true", {"payload": {"team": "platform"}, "points": [point_id("on-call")]})
        first = names(db.call("POST", QUERY, search_body(embed(ask))))[0]
        print(f"   {word:9} team: {count(db, rules['must, right'])} current points, first answer {first}")
        assert (count(db, rules["must, right"]), first == "on-call") == ((23, True) if word == "set" else (22, False))

    print("\n7. MEMORY, in GB of 1024 ** 3 bytes")
    for label, bits, cold in (("vectors in RAM", None, False), ("4-bit copy pinned, originals cold", 4, True), ("1-bit copy pinned, originals cold", 1, True)):
        print(f"   10 million of 1,536, {label}: {ram(10_000_000, 1536, bits, cold):.1f}")
    assert round(ram(2_000_000, 768), 2) == 7.33                 # the worked example on Qdrant's page
    assert [round(ram(10_000_000, 1536, b, c), 1) for b, c in ((None, False), (4, True), (1, True))] == [71.0, 10.9, 4.4]

    print("\n8. REPLICAS")
    for replicas, factor in ((2, 1), (2, 2), (3, 1), (3, 2)):
        print(f"   {replicas} replicas, factor {factor}: one down -> {outcome(replicas, 1, factor)}")
    assert outcome(2, 1, 2) == (False, True) and outcome(3, 1, 2) == (True, True)


def ram(points, size, bits=None, cold=False, m=16):
    """RAM to plan for, by the formulas of Qdrant's capacity page. Payloads stay on disk, no payload index."""
    vectors = 0 if cold else points * size * 4
    copy = points * size * bits / 8 if bits else 0
    graph = points * m * 2 * 4 * 1.2
    ids = points * 52
    return (vectors + copy + graph + ids) * 1.2 / 1024 ** 3


def outcome(replicas, down, factor):
    """(a write is accepted, a search is answered) while `down` replicas of the shard are away."""
    alive = replicas - down
    return alive >= factor, alive >= 1


if __name__ == "__main__":
    curl() if "--curl" in sys.argv else main()
