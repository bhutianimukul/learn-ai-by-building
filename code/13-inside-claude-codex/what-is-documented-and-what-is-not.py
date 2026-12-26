"""What is documented, inferred and not public: an evidence table for ten claims about closed models.

Run:  python what-is-documented-and-what-is-not.py      no key, nothing is sent anywhere

Needs only the Python standard library and code/_lib/claim_desk.py from this repository.

The idea: a claim gets its label from sources, not from how sure it sounds.
  documented   the maker says it, about this model. It may say that the claim is false.
  inferred     the maker does not say it, but every fact it rests on is documented.
  not public   we looked where the maker would say it, and it is not there.
  not checked  nobody looked. This is a to-do, not a finding.

The quotes were read on 2026-12-26. No model was run. Silence was checked in one place, the
276-page system card of Claude Opus 5.6 and Sonnet 5.6, by searching its text.
"""

import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from claim_desk import CLAIMS, OPENED, SOURCES, covers, label, label_on, origin, recheck

BY_ID = {c["id"]: c for c in CLAIMS}


def main():
    print(f"1. THE TABLE (sources opened {OPENED})")
    for claim in CLAIMS:
        name, verdict = label(claim, SOURCES)
        print(f"   {name:11} {verdict or '-':4} {claim['text']}")
    count = Counter(label(c, SOURCES)[0] for c in CLAIMS)
    print("  ", dict(count))
    assert count == {"documented": 6, "inferred": 2, "not public": 2}
    said = Counter(label(c, SOURCES)[1] for c in CLAIMS)
    assert said["no"] == 5 and said["yes"] == 1, "five of the six documented claims are documented as false"

    print("\n2. WITHOUT THE SCOPE CHECK (match on the topic alone)")
    changed = []
    for c in CLAIMS:
        everyone = [{**s, "vendor": c["vendor"], "models": ["*"]} for s in SOURCES]    # every page is about everything
        if label(c, everyone) != label(c, SOURCES):
            changed.append(c["id"])
            print("  ", c["id"], "becomes", label(c, everyone))
    print("   labels that change:", changed)
    assert changed == ["claude-moe"]

    print("\n3. WHAT THE TWO INFERENCES REST ON")
    for c in CLAIMS:
        for p in c["premises"]:
            source = next(s for s in SOURCES if covers(s, {**c, "topic": p}))
            print(f"   {c['id']:15} {p:14} {source['title']}")
    old, new = 1_000_000, 1_000_000 * 130 // 100
    print(f"   {old:,} tokens at $5 per million: ${old * 5 / 1e6:.2f}   the same text as {new:,} tokens: ${new * 5 / 1e6:.2f}")
    assert new * 5 / 1e6 == 6.5
    without = [s for s in SOURCES if s["id"] != "models-old"]
    print("   without the price page:", label(BY_ID["tokenizer-bill"], without))
    assert label(BY_ID["tokenizer-bill"], without) == ("not checked", None)

    print("\n4. REPEATED IS NOT CONFIRMED (six made-up pages)")
    cites = {"blog A": "blog B", "blog B": "newsletter", "video": "newsletter", "newsletter": "forum post",
             "blog C": "blog A", "forum post": None}
    origins = {origin(page, cites) for page in cites}
    print(f"   {len(cites)} pages, {len(origins)} origin: {origins}")
    assert origins == {"forum post"}

    print("\n5. THE SAME CLAIM ON THREE DAYS")
    text_size = {"id": "text-size", "vendor": "OpenAI", "model": "GPT-6 Astra", "topic": "text-size", "premises": [], "text": ""}
    summary = {"id": "training-summary", "title": "OpenAI, public summary of training content", "vendor": "OpenAI",
               "models": ["GPT-6 Astra"], "topics": ["text-size"], "says": "yes", "date": "2026-09-02", "quote": "More than 10 trillion tokens"}
    for day in ("2026-08-01", "2026-09-02", OPENED):
        print("  ", day, label_on(text_size, SOURCES + [summary], day))
    assert label_on(text_size, SOURCES + [summary], "2026-08-01")[0] == "not checked"
    assert label_on(text_size, SOURCES + [summary], "2026-09-02") == ("documented", "yes")

    living = [s for s in SOURCES if not s["date"]]
    print(f"\n6. RECHECK: {len(living)} of {len(SOURCES)} sources are living pages, due {recheck(living[0])}")
    assert len(living) == 8 and recheck(living[0]) == "2027-01-25"
    print("\nAll checks passed.")


if __name__ == "__main__":
    main()
