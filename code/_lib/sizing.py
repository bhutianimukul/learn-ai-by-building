"""Supplied for the lesson "When plain Postgres is enough" (9-rag/when-postgres-is-enough). Standard library only.

A sizing calculator. It is arithmetic, not a benchmark, and it stands on numbers that YOU must replace:

    RATE      rows of 384 numbers that one core compares in a second. 1,000,000 is an ASSUMPTION, not a measurement of
              Postgres. Measure your own: time one exact query and divide.
    LIMIT     seconds one search may take
    BUSY      share of the cores that searches may keep busy
    ROOM      share of the memory that the vector index may fill

The five cases are invented. index_gb is the page arithmetic of the lesson 9-rag/pgvector, from the source of pgvector 1.0.0
for m = 16, without the upper layers.

    size(case)      {"seen", "seconds", "cores", "full_gb", "half_gb"}
    decide(case)    "scan", "index", "half index" or "more than one server"
"""

RATE, LIMIT, BUSY, ROOM = 1_000_000, 0.1, 0.5, 0.5
SERVER = {"cores": 16, "memory_gb": 64}

# rows: all vectors. numbers: per vector. qps: searches per second at the busiest time. seen: rows the filter leaves, at most.
CASES = {
    "help centre":   {"rows": 1_300, "numbers": 1536, "qps": 5, "seen": 1_300},
    "company wiki":  {"rows": 400_000, "numbers": 768, "qps": 5, "seen": 400_000},
    "many tenants":  {"rows": 20_000_000, "numbers": 768, "qps": 50, "seen": 10_000},
    "product search": {"rows": 5_000_000, "numbers": 1024, "qps": 50, "seen": 5_000_000},
    "web archive":   {"rows": 2_000_000_000, "numbers": 768, "qps": 200, "seen": 2_000_000_000},
}


def scan_seconds(rows, numbers, rate=RATE):
    return rows * (numbers / 384) / rate


def cores_busy(qps, seconds):
    return qps * seconds


def index_gb(rows, numbers, bytes_each=4):
    vector = -(-(72 + bytes_each * numbers + 8) // 8) * 8
    per_page = 8160 // (vector + 200 + 8)
    return -(-rows // per_page) * 8192 / 1e9


def size(case, rate=RATE):
    seconds = scan_seconds(case["seen"], case["numbers"], rate)
    return {"seen": case["seen"], "seconds": seconds, "cores": cores_busy(case["qps"], seconds),
            "full_gb": index_gb(case["rows"], case["numbers"]), "half_gb": index_gb(case["rows"], case["numbers"], 2)}


def decide(case, server=SERVER, rate=RATE, limit=LIMIT):
    need = size(case, rate)
    if need["seconds"] <= limit and need["cores"] <= BUSY * server["cores"]:
        return "scan"
    if need["full_gb"] <= ROOM * server["memory_gb"]:
        return "index"
    if need["half_gb"] <= ROOM * server["memory_gb"]:
        return "half index"
    return "more than one server"
