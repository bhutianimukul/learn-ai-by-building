# Supplied for the lesson "Compaction in Claude Code and Codex" (13-inside-claude-codex/compaction-in-claude-code-and-codex).
#
#   1. An INVENTED session: eight items with sizes in tokens, and ten facts, each at a place in one item.
#   2. The rules of two products, as small functions. The Codex rules follow its source at commit
#      f8cc658d4616a071489aa0d2d67a04b57cb20412. The Claude Code rules follow its docs of 2026-12-26.
#      Neither product was run, and no model is used: the summary is left EMPTY on purpose.
#
# Standard library only. widgets/compaction-in-claude-code-and-codex.js holds a copy of the rules.

# ---------- 1. the session ----------

ROOT_FILE = 800        # the instruction file in the project's root: CLAUDE.md or AGENTS.md


def make_session(paste=12_000, later_skills=0):
    """The conversation, oldest first. `paste` is the size of the pasted log, `later_skills` adds skills of 6,000 tokens."""
    items = [
        {"name": "first message", "kind": "user", "tokens": 300},
        {"name": "api/ instructions", "kind": "nested", "tokens": 900},
        {"name": "docs/limits.md", "kind": "read", "tokens": 6_000},
        {"name": "release skill", "kind": "skill", "tokens": 7_000},
        {"name": "decision", "kind": "assistant", "tokens": 500},
        {"name": "pasted log", "kind": "user", "tokens": paste},
        {"name": "edit of src/app.py", "kind": "edit", "tokens": 1_200},
        {"name": "last message", "kind": "user", "tokens": 60},
    ]
    return items[:5] + [{"name": f"skill {i + 1}", "kind": "skill", "tokens": 6_000}
                        for i in range(later_skills)] + items[5:]


SESSION = make_session()


def make_facts(paste=12_000):
    """Ten facts: (what, the item it is in, how many tokens into that item it stands)."""
    return [
        ("Use tabs, not spaces.", "root instructions", 100),
        ("Every api/ handler logs its caller.", "api/ instructions", 100),
        ("Never touch the payments folder.", "first message", 100),
        ("The upload limit is 30 MB.", "docs/limits.md", 3_000),
        ("Release step 1: freeze main.", "release skill", 200),
        ("Release step 9: tell support.", "release skill", 6_500),
        ("We chose SQLite, because one writer is enough.", "decision", 200),
        ("Error E-4417, in the middle of the log.", "pasted log", paste // 2),
        ("src/app.py was changed.", "edit of src/app.py", 0),
        ("Now make the upload test pass.", "last message", 20),
    ]


FACTS = make_facts()

# ---------- 2. the rules ----------

CODEX_BUDGET = 64_000          # core/src/compact_remote_v2.rs: OpenAI as provider
CODEX_LOCAL_BUDGET = 20_000    # core/src/compact.rs: other providers
SKILL_CAP, SKILLS_CAP = 5_000, 25_000          # Claude Code docs, Skills
CLAUDE_POINTS = {"auto, window of 1,000,000": 367_000, "/autocompact 1M": 967_000}     # Claude Code docs, "about"


def codex_limit(window, configured=None):
    """The size at which Codex compacts by itself."""
    ninety = window * 9 // 10
    return ninety if configured is None else min(configured, ninety)


def keep_user_messages(items, budget):
    """Codex: the user's messages, newest first, until the budget is spent. {name: tokens kept}"""
    kept, remaining = {}, budget
    for item in reversed(items):
        if item["kind"] != "user":
            continue
        if remaining == 0:
            break
        kept[item["name"]] = min(item["tokens"], remaining)
        remaining -= kept[item["name"]]
    return kept


def reattach_skills(items):
    """Claude Code: the start of each skill used, newest first, within both caps. {name: tokens kept}"""
    kept, used = {}, 0
    for item in reversed(items):
        if item["kind"] != "skill":
            continue
        size = min(item["tokens"], SKILL_CAP)
        if used + size > SKILLS_CAP:
            break                      # our reading: the docs do not say whether a last piece is cut to fit
        kept[item["name"]] = size
        used += size
    return kept


def in_kept_part(at, tokens, kept, cut):
    """Is the place `at` still there when an item of `tokens` is cut to `kept`? cut: "end" or "middle"."""
    if kept >= tokens:
        return True
    if cut == "end":
        return at < kept
    return at < kept / 2 or at >= tokens - kept / 2


def fate(product, fact, items, budget=CODEX_BUDGET):
    """back: code puts it back. on demand: a file loads again later. summary: only the summary can carry it."""
    what, place, at = fact
    if place == "root instructions":
        return "back"
    item = next(i for i in items if i["name"] == place)
    if product == "codex":
        kept, cut = keep_user_messages(items, budget), "middle"
    else:
        kept, cut = reattach_skills(items), "end"
        if item["kind"] == "edit":
            return "back"              # the path only, for up to five files
        if item["kind"] == "nested":
            return "on demand"
    if place in kept and in_kept_part(at, item["tokens"], kept[place], cut):
        return "back"
    return "summary"


def cut_middle(text, max_tokens):
    """Codex, utils/string/src/truncate.rs: keep the two ends, say in the middle how much is gone."""
    data = text.encode()
    room = max_tokens * 4              # Codex estimates 4 bytes to a token
    if len(data) <= room:
        return text
    left = room // 2
    head = data[:left].decode(errors="ignore")
    tail = data[len(data) - (room - left):].decode(errors="ignore")
    gone = -(-(len(data) - room) // 4)
    return f"{head}…{gone} tokens truncated…{tail}"
