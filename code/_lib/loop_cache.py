"""Supplied for the lesson "Caching inside the loop": a coding session as a list of blocks, and a model of a prompt cache.

Nothing here talks to a model. The sizes are invented and say so. The rules follow Anthropic's prompt caching guide,
read on 26 December 2026: only an exact start can be read, an entry exists only where a request had a mark, a request
looks back over at most 20 positions from each mark, every read starts the lifetime again, and each model has its own cache.
Left out: the minimum length (512 tokens on the current models), and the rule that a run of tool calls is one position.
"""

# A block is (name, text, tokens). Two blocks are the same only if all three are the same.
HEAD = [("tools", "v1", 12_000), ("system", "v1", 4_000), ("project", "v1", 2_000)]
ADDED = [600, 4_200, 900, 7_800, 1_500, 3_000, 500, 5_200, 1_100, 2_400]      # what each turn adds. Invented
AT = 6                                                                        # the turn at which something changes
LOOK_BACK = 20

# Dollars for a million tokens, 26 December 2026: normal input, write for 5 minutes, write for 1 hour, read, output.
PRICES = {
    "Opus 5.6": {"input": 4, "write_5m": 5, "write_1h": 8, "read": 0.20, "output": 20},
    "Sonnet 5.6": {"input": 2, "write_5m": 2.5, "write_1h": 4, "read": 0.10, "output": 10},
    "Haiku 5.5": {"input": 0.1, "write_5m": 0.125, "write_1h": 0.2, "read": 0.01, "output": 0.5},   # up to 100,000 tokens
}
NOTE = ("note", "The mode is now: plan only.", 100)


def size(blocks):
    return sum(tokens for _, _, tokens in blocks)


def session():
    """Ten requests. Each is the one before it, plus one new block at the end."""
    turns = [(f"turn {n}", "v1", tokens) for n, tokens in enumerate(ADDED, 1)]
    return [HEAD + turns[:n] for n in range(1, len(turns) + 1)]


def edited(requests, name, text="v2", at=AT):
    """The same session, but from turn `at` on one block has another text of the same length."""
    return [[(b[0], text, b[2]) if b[0] == name and turn >= at else b for b in request]
            for turn, request in enumerate(requests, 1)]


def clock(requests):
    """The system prompt holds the time of day, so it is different in every request."""
    return [[(b[0], f"10:{turn:02}", b[2]) if b[0] == "system" else b for b in request]
            for turn, request in enumerate(requests, 1)]


def noted(requests, at=AT, note=NOTE):
    """A change told in a new message: it stands before turn `at`, and it stays there."""
    place = len(HEAD) + at - 1
    return [r[:place] + [note] + r[place:] if turn >= at else r for turn, r in enumerate(requests, 1)]


def compacted(requests, at=AT, summary=1_500):
    """Before turn `at` the conversation so far is replaced by a summary."""
    place = len(HEAD) + at - 1
    return [HEAD + [("summary", "v1", summary)] + r[place:] if turn >= at else r for turn, r in enumerate(requests, 1)]


def marks_of(blocks):
    """Our choice: one mark after the system prompt, one at the end."""
    return [2, len(blocks)]


class Cache:
    def __init__(self, lifetime=5):
        self.lifetime = lifetime
        self.entries = {}                                  # (model, the exact start) -> the minute it was last used

    def send(self, blocks, minute=0, model="Opus 5.6", marks=None):
        """Returns (blocks read, blocks up to the last mark). Stores an entry at every mark."""
        marks = sorted(marks or marks_of(blocks))
        found = 0
        for mark in reversed(marks):
            for end in range(mark, max(0, mark - LOOK_BACK), -1):
                used = self.entries.get((model, tuple(blocks[:end])))
                if used is not None and minute - used < self.lifetime:
                    found = end
                    break
            if found:
                break
        for end in [m for m in marks if m >= found] + ([found] if found else []):
            self.entries[model, tuple(blocks[:end])] = minute
        for end in (m for m in marks if m < found):        # a read keeps the shorter starts alive too
            if (model, tuple(blocks[:end])) in self.entries:
                self.entries[model, tuple(blocks[:end])] = minute
        return found, marks[-1]


def dollars(row, model="Opus 5.6", lifetime=5):
    """The input of one request. Output is not in it."""
    price = PRICES[model]
    write = price["write_5m"] if lifetime == 5 else price["write_1h"]
    return (row["read"] * price["read"] + row["written"] * write + row["fresh"] * price["input"]) / 1e6


def run(requests, pause=0, at=AT, lifetime=5, models=None):
    """One row for each turn. One minute passes between turns, and `pause` more before turn `at`."""
    cache, rows = Cache(lifetime), []
    for turn, blocks in enumerate(requests, 1):
        model = (models or {}).get(turn, "Opus 5.6")
        minute = turn + (pause if turn >= at else 0)
        found, last = cache.send(blocks, minute, model)
        row = {"turn": turn, "sent": size(blocks), "read": size(blocks[:found]), "written": size(blocks[found:last]),
               "fresh": size(blocks[last:]), "model": model}
        rows.append({**row, "dollars": dollars(row, model, lifetime)})
    return rows


def total(rows, key):
    return sum(row[key] for row in rows)


def hit_rate(rows):
    return total(rows, "read") / total(rows, "sent")


def show(rows):
    print("turn     sent     read  written")
    for row in rows:
        print(f"{row['turn']:4} {row['sent']:8,} {row['read']:8,} {row['written']:8,}")
    print(f" all {total(rows, 'sent'):8,} {total(rows, 'read'):8,} {total(rows, 'written'):8,}")
    print(f"read from the cache: {hit_rate(rows):.1%}. input: ${total(rows, 'dollars'):.3f}")
