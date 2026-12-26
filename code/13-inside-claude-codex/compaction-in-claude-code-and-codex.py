"""Compaction in Claude Code and Codex: what comes back without the summary's help.

Run:  python compaction-in-claude-code-and-codex.py        no key, no network, neither product is started

Needs only the Python standard library and code/_lib/two_compactors.py from this repository.

The idea: compaction makes one summary, and then CODE builds the new list. So leave the summary
empty and see which facts are still there. Those are the ones you can rely on. The rest depend on
what a model chose to write down.

What is real and what is ours. The Codex rules follow its source at commit f8cc658 (25 December
2026). The Claude Code rules follow its docs, read on 26 December 2026. The session is invented,
with sizes given in tokens. Nobody ran either product for this file.

The steps:
  1. when each product compacts by itself
  2. Codex: the user's messages, newest first, within a budget
  3. Claude Code: the start of each skill used, within two caps
  4. ten facts, two products, one empty summary
  5. a large paste, and a sixth skill
  6. cutting a real text in the middle, and many compactions in one session
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from two_compactors import (CLAUDE_POINTS, CODEX_BUDGET, CODEX_LOCAL_BUDGET, FACTS, SESSION, codex_limit, cut_middle,
                            fate, keep_user_messages, make_facts, make_session, reattach_skills)


def rounds_survived(first, per_round, budget):
    """How many compactions the first message comes through whole, when each round adds one message of per_round tokens."""
    rounds, sizes = 0, [first]
    while True:
        sizes.append(per_round)
        items = [{"name": i, "kind": "user", "tokens": t} for i, t in enumerate(sizes)]
        kept = keep_user_messages(items, budget)
        if kept.get(0) != first:
            return rounds
        rounds += 1
        sizes = [kept[i] for i in sorted(kept)]


def main():
    print("1. When compaction starts by itself")
    for window, configured in [(272_000, None), (500_000, None), (272_000, 100_000), (272_000, 260_000)]:
        print(f"   Codex, window {window:,}, configured {configured}: {codex_limit(window, configured):,}")
    for name, point in CLAUDE_POINTS.items():
        print(f"   Claude Code, {name}: about {point:,}")
    assert codex_limit(272_000) == 244_800 and codex_limit(500_000) == 450_000
    assert codex_limit(272_000, 260_000) == 244_800, "a configured limit cannot go above 90%"

    print("\n2. Codex keeps the user's messages")
    for paste in (12_000, 30_000, 70_000):
        for budget in (CODEX_BUDGET, CODEX_LOCAL_BUDGET):
            print(f"   paste {paste:,}, budget {budget:,}: {keep_user_messages(make_session(paste), budget)}")
    assert keep_user_messages(make_session(30_000), 20_000) == {"last message": 60, "pasted log": 19_940}
    assert keep_user_messages(make_session(70_000), 64_000) == {"last message": 60, "pasted log": 63_940}

    print("\n3. Claude Code puts skills back")
    for later in (0, 4, 5):
        kept = reattach_skills(make_session(later_skills=later))
        print(f"   {later + 1} skills used: {kept}  total {sum(kept.values()):,}")
    assert "release skill" in reattach_skills(make_session(later_skills=4))
    assert "release skill" not in reattach_skills(make_session(later_skills=5))

    print("\n4. Ten facts, an empty summary")
    counts = {"claude": [], "codex": []}
    for fact in FACTS:
        row = [fate(product, fact, SESSION) for product in ("claude", "codex")]
        counts["claude"].append(row[0])
        counts["codex"].append(row[1])
        print(f"   {fact[0]:48} Claude Code: {row[0]:10} Codex: {row[1]}")
    assert [counts["claude"].count(k) for k in ("back", "on demand", "summary")] == [3, 1, 6]
    assert [counts["codex"].count(k) for k in ("back", "on demand", "summary")] == [4, 0, 6]
    assert sum(a == b == "summary" for a, b in zip(counts["claude"], counts["codex"])) == 3
    assert sum(a == b == "back" for a, b in zip(counts["claude"], counts["codex"])) == 1

    print("\n5. The same facts after a paste of 30,000 tokens, on Codex's other path (20,000)")
    items = make_session(30_000)
    lost = [f[0] for f in make_facts(30_000) if fate("codex", f, items, CODEX_LOCAL_BUDGET) == "summary"
            and fate("codex", f, items, CODEX_BUDGET) == "back"]
    print("   no longer put back:", lost)
    assert lost == ["Never touch the payments folder.", "Error E-4417, in the middle of the log."]

    print("\n6. Cutting a text, and many rounds")
    log = "start " + "x" * 200 + " E-4417 " + "y" * 200 + " end"
    print("  ", cut_middle(log, 10))
    assert cut_middle(log, 10).startswith("start") and "E-4417" not in cut_middle(log, 10)
    assert cut_middle("short", 10) == "short"
    for budget in (CODEX_BUDGET, CODEX_LOCAL_BUDGET):
        print(f"   budget {budget:,}: the first message (300) comes through {rounds_survived(300, 12_000, budget)} compactions")
    assert rounds_survived(300, 12_000, 64_000) == 5 and rounds_survived(300, 12_000, 20_000) == 1
    print("\nAll checks passed.")


if __name__ == "__main__":
    main()
