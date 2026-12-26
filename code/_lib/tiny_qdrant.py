"""Supplied for the lesson 9-rag/a-dedicated-vector-database: a stand-in that speaks a small part of Qdrant's REST API.

This is NOT Qdrant, and no Qdrant ran. It is a dictionary and two loops that accept requests in the shape of Qdrant's
documentation (read on 2026-12-26, version 1.21.0), so that you can write the requests and see what they mean. It compares
the query with every point: no graph, no disk, no network, no speed. Its error texts are its own.

    db = TinyQdrant()
    db.call("PUT", "/collections/handbook", {"vectors": {"size": 384, "distance": "Cosine"}})
    db.call("PUT", "/collections/handbook/points?wait=true", {"points": [...]})
    db.call("POST", "/collections/handbook/points/query", {"query": [...], "limit": 3})
    db.work()            do the writes that were only acknowledged (Qdrant does this on its own, in the background)

What it understands: collections (create, change), points (upsert, delete, query, count), payload (set, overwrite), payload
indexes, filters with must, should and must_not on match and range, binary quantization, strict mode for unindexed filters.
A request it does not like raises BadRequest.

    ROWS          the 25 handbook documents as rows of a table: doc, title, team, updated, current, vector
    QUESTIONS     30 questions with `text` and `answers`
    embed(text)   the recorded embedding of a question: 384 numbers from all-MiniLM-L6-v2
    filled()      a TinyQdrant that already holds the 25 rows, in the collection "handbook"

The page's widget has the same logic in JavaScript: change both. Standard library only.
"""
from math import sqrt
from uuid import NAMESPACE_URL, UUID, uuid5

try:
    DOCS, QUESTIONS, TEXTS, VECTORS                 # in a cell, `uses` has already run both files
except NameError:
    from handbook import DOCS, QUESTIONS, TEXTS
    from handbook_vectors import VECTORS

OUTDATED = {"refund-policy-2024", "on-call-2025"}
ROWS = [{"doc": d["id"], "title": d["title"], "team": d["team"], "updated": d["updated"],
         "current": d["id"] not in OUTDATED, "vector": VECTORS[TEXTS[d["id"]]]} for d in DOCS]


class BadRequest(Exception):
    pass


def embed(text):
    return VECTORS[text]


def unit(v):
    size = sqrt(sum(x * x for x in v)) or 1
    return [x / size for x in v]


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def bits(v):
    """One bit per number: 1 when it is positive."""
    return sum((x > 0) << i for i, x in enumerate(v))


def agree(a, b, size):
    """In how many of `size` places two bit codes are the same."""
    return size - bin(a ^ b).count("1")


def holds(condition, payload):
    value = payload.get(condition["key"])
    values = value if isinstance(value, list) else [value]
    if "match" in condition:
        return condition["key"] in payload and condition["match"]["value"] in values
    if "range" in condition:
        test = {"gt": lambda x, y: x > y, "gte": lambda x, y: x >= y, "lt": lambda x, y: x < y, "lte": lambda x, y: x <= y}
        return any(isinstance(x, (int, float)) and all(test[k](x, y) for k, y in condition["range"].items()) for x in values)
    raise BadRequest(f"400: this stand-in knows match and range, not {sorted(condition)}")


def matches(rule, payload):
    """must: all of them. should: at least one. must_not: none of them."""
    return (all(holds(c, payload) for c in rule.get("must", []))
            and (not rule.get("should") or any(holds(c, payload) for c in rule["should"]))
            and not any(holds(c, payload) for c in rule.get("must_not", [])))


def fields(rule):
    return {c["key"] for part in ("must", "should", "must_not") for c in rule.get(part, [])}


class TinyQdrant:
    def __init__(self):
        self.collections, self.waiting, self.rescored = {}, [], 0

    def call(self, method, path, body=None):
        path, _, options = path.partition("?")
        parts = path.strip("/").split("/")
        if len(parts) < 2 or parts[0] != "collections":
            raise BadRequest(f"404: no such path {path}")
        name, what = parts[1], "/".join(parts[2:])
        body = body or {}
        if not what:
            return self.collection(method, name, body)
        if name not in self.collections:
            raise BadRequest(f"404: there is no collection {name!r}")
        c = self.collections[name]
        if (method, what) == ("POST", "points/query"):
            return {"result": {"points": self.query(c, body)}, "status": "ok"}
        if (method, what) == ("POST", "points/count"):
            self.guard(c, body.get("filter", {}))
            return {"result": {"count": sum(matches(body.get("filter", {}), p["payload"]) for p in c["points"].values())}, "status": "ok"}
        writes = {("PUT", "points"): self.upsert, ("POST", "points/delete"): self.delete, ("POST", "points/payload"): self.set_payload,
                  ("PUT", "points/payload"): self.overwrite_payload, ("PUT", "index"): self.index}
        if (method, what) not in writes:
            raise BadRequest(f"404: this stand-in does not know {method} {path}")
        self.waiting.append(lambda: writes[method, what](c, body))
        if "wait=true" not in options:
            return {"result": {"status": "acknowledged"}, "status": "ok"}
        self.work()
        return {"result": {"status": "completed"}, "status": "ok"}

    def work(self):
        todo, self.waiting = self.waiting, []
        for write in todo:
            write()

    def collection(self, method, name, body):
        if method == "PUT":
            if name in self.collections:
                raise BadRequest(f"409: the collection {name!r} exists already")
            self.collections[name] = {"size": body["vectors"]["size"], "points": {}, "indexed": set(), "binary": False, "strict": False}
        elif method != "PATCH" or name not in self.collections:
            raise BadRequest(f"404: cannot {method} the collection {name!r}")
        c = self.collections[name]
        c["binary"] = c["binary"] or "binary" in body.get("quantization_config", {})
        strict = body.get("strict_mode_config", {})
        c["strict"] = strict.get("enabled", c["strict"]) and strict.get("unindexed_filtering_retrieve") is False
        return {"result": True, "status": "ok"}

    def upsert(self, c, body):
        for p in body["points"]:
            key = p["id"]
            if not (isinstance(key, int) and key >= 0):
                try:
                    key = str(UUID(key))
                except (ValueError, AttributeError, TypeError):
                    raise BadRequest(f"400: a point id is a whole number or a UUID, not {key!r}") from None
            if len(p["vector"]) != c["size"]:
                raise BadRequest(f"400: this collection takes vectors of {c['size']} numbers, not {len(p['vector'])}")
            v = unit(p["vector"])
            c["points"][key] = {"id": key, "vector": v, "bits": bits(v), "payload": dict(p.get("payload") or {})}

    def chosen(self, c, body):
        return [p for p in c["points"].values() if p["id"] in body.get("points", []) or ("filter" in body and matches(body["filter"], p["payload"]))]

    def delete(self, c, body):
        for p in self.chosen(c, body):
            del c["points"][p["id"]]

    def set_payload(self, c, body):
        for p in self.chosen(c, body):
            p["payload"].update(body["payload"])

    def overwrite_payload(self, c, body):
        for p in self.chosen(c, body):
            p["payload"] = dict(body["payload"])

    def index(self, c, body):
        c["indexed"].add(body["field_name"])

    def guard(self, c, rule):
        missing = sorted(fields(rule) - c["indexed"])
        if c["strict"] and missing:
            raise BadRequest(f"400: strict mode: no payload index on {missing}")

    def query(self, c, body):
        rule, limit = body.get("filter", {}), body.get("limit", 10)
        if len(body["query"]) != c["size"]:
            raise BadRequest(f"400: this collection takes vectors of {c['size']} numbers, not {len(body['query'])}")
        self.guard(c, rule)
        q = unit(body["query"])
        found = [p for p in c["points"].values() if matches(rule, p["payload"])]
        options = body.get("params", {}).get("quantization", {})
        exact = lambda p: dot(q, p["vector"])
        self.rescored = 0
        if c["binary"] and not options.get("ignore"):
            code = bits(q)
            rough = lambda p: agree(code, p["bits"], c["size"]) / c["size"]
            found.sort(key=lambda p: (-rough(p), p["payload"].get("doc", ""), str(p["id"])))
            if options.get("rescore", True):
                found = found[:int(options.get("oversampling", 1) * limit)]
                self.rescored = len(found)
            else:
                exact = rough
        found.sort(key=lambda p: (-exact(p), p["payload"].get("doc", ""), str(p["id"])))
        return [{"id": p["id"], "score": round(exact(p), 4), **({"payload": p["payload"]} if body.get("with_payload") else {})} for p in found[:limit]]


def filled():
    db = TinyQdrant()
    db.call("PUT", "/collections/handbook", {"vectors": {"size": 384, "distance": "Cosine"}})
    db.call("PUT", "/collections/handbook/points?wait=true", {"points": [
        {"id": str(uuid5(NAMESPACE_URL, "handbook/" + r["doc"])), "vector": r["vector"], "payload": {k: v for k, v in r.items() if k != "vector"}}
        for r in ROWS]})
    return db
