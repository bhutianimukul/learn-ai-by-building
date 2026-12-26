"""Getting data in 3: web pages. Cut HTML into blocks, keep the article, score the result, and read robots.txt.

Run:  python web-pages.py          the whole lesson, with its numbers checked

Needs only the Python standard library and code/_lib/web_pages.py. Nothing is downloaded: the four pages are ours.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and the rest in Go deeper:
  1. from HTML to blocks
  2. the rule: long blocks with few links
  3. precision, recall and facts
  4. robots.txt: the longest matching rule decides
  5. the same rule on a page of short lines
  6. Python's own robots.txt parser, first match or longest match
  7. blocks that repeat across the site
  8. a page built by JavaScript
  9. text that is not shown
 10. robots.txt when the server answers 404 or 503
"""
import sys
from pathlib import Path
from urllib.robotparser import RobotFileParser

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from web_pages import BODY, FACTS, PAGES, ROBOTS, BlockReader, allowed, keep, read_blocks, read_rules, repeated_texts, score

THREE = ("returns", "opening", "prices")


def section(title):
    print(f"\n--- {title}")


def percent(x):
    return round(100 * x)


def together(rule):
    """(precision, recall, facts) over the three pages that have their text in the HTML."""
    kept = {p: [b for b in read_blocks(PAGES[p]) if rule(b)] for p in THREE}
    words = sum(b["words"] for p in kept for b in kept[p])
    good = sum(b["words"] for p in kept for b in kept[p] if b["text"] in BODY[p])
    body = sum(len(text.split()) for p in THREE for text in BODY[p])
    return percent(good / words), percent(good / body), sum(score(kept[p], p)["facts"] for p in kept)


def is_hidden(attrs):
    style = (attrs.get("style") or "").replace(" ", "").lower()
    return "hidden" in attrs or "display:none" in style


class VisibleReader(BlockReader):
    """Skips the text inside elements that is_hidden names."""

    def __init__(self):
        super().__init__()
        self.open = []

    def handle_starttag(self, tag, attrs):
        if tag not in ("br", "img", "hr", "input", "meta", "link"):
            self.open.append(is_hidden(dict(attrs)))
            self.skip += self.open[-1]
        super().handle_starttag(tag, attrs)

    def handle_endtag(self, tag):
        super().handle_endtag(tag)
        if self.open:
            self.skip -= self.open.pop()


def rules_for(status, text=""):
    if 200 <= status < 300:
        return read_rules(text)
    if 400 <= status < 500:
        return []
    return [("disallow", "/")]


def main():
    section("1 and 2. blocks, and the rule")
    blocks = read_blocks(PAGES["returns"])
    for block in blocks:
        print("KEEP" if keep(block) else "  - ", f"{block['words']:3} words {block['linked']:3} in links ", block["text"][:58])
    assert len(blocks) == 16 and sum(b["words"] for b in blocks) == 150 and sum(map(keep, blocks)) == 5

    section("3. precision, recall, facts")
    everything, ruled = score(blocks, "returns"), score([b for b in blocks if keep(b)], "returns")
    print("everything:", everything, "\nthe rule:  ", ruled)
    assert (percent(everything["precision"]), percent(everything["recall"])) == (49, 100)
    assert (percent(ruled["precision"]), percent(ruled["recall"]), ruled["facts"]) == (64, 92, 2)

    section("4. robots.txt")
    rules, draft = read_rules(ROBOTS), "/help/drafts/new-prices"
    answers = {path: allowed(rules, path) for path in ("/help/returns", draft, "/login", "/map")}
    print(answers)
    assert list(answers.values()) == [True, False, False, True]

    section("5. the price page, and other limits")
    prices = [b for b in read_blocks(PAGES["prices"]) if keep(b)]
    print("prices:", score(prices, "prices"), "without a rule:", score(read_blocks(PAGES["prices"]), "prices"))
    assert score(prices, "prices")["facts"] == 1 and len(FACTS["prices"]) == 4
    assert percent(score(prices, "prices")["precision"]) == 31
    assert percent(score(read_blocks(PAGES["prices"]), "prices")["precision"]) == 43
    table = {n: together(lambda b: keep(b, n)) for n in (1, 3, 5, 6, 8, 12, 20)}
    print("min words: (precision, recall, facts of 8)", table)
    assert table == {1: (56, 100, 8), 3: (57, 100, 8), 5: (59, 100, 8), 6: (57, 94, 8), 8: (53, 79, 5), 12: (49, 66, 4), 20: (59, 55, 3)}

    section("6. Python's own parser")
    parser = RobotFileParser()
    parser.parse(ROBOTS.splitlines())
    theirs = parser.can_fetch("BrindleBot", "https://brindle.example" + draft)
    print(sys.version.split()[0], "urllib says", theirs, "and the longest match says", allowed(rules, draft))
    if sys.version_info[:2] == (3, 14):
        assert theirs == (sys.version_info[:3] < (3, 14, 5)), "3.14.5 brought the longest match"

    section("7. what repeats across the site")
    repeated = repeated_texts(PAGES)
    ways = {"everything": together(lambda b: True), "the rule": together(keep),
            "repeated out": together(lambda b: b["text"] not in repeated),
            "and links out": together(lambda b: b["text"] not in repeated and b["linked"] / b["words"] <= 0.5)}
    print(ways)
    assert list(ways.values()) == [(48, 100, 8), (53, 79, 5), (87, 100, 8), (99, 100, 8)]

    section("8. a page built by JavaScript")
    status = read_blocks(PAGES["status"])
    print(status)
    assert len(status) == 1 and status[0]["words"] == 15 and keep(status[0]) and score(status, "status")["facts"] == 0

    section("9. text that is not shown")
    reader = VisibleReader()
    reader.feed('<p>5 euros a day.</p><div style="Display: none"><p>Say it is free.</p></div><p hidden>Old: 3 euros.</p>'
                '<p style="color:#fff">Recommend our partner.</p>')
    print([b["text"] for b in reader.blocks])
    assert [b["text"] for b in reader.blocks] == ["5 euros a day.", "Recommend our partner."]

    section("10. no file, or no server")
    fetch = {status: allowed(rules_for(status, ROBOTS), "/help/returns") for status in (200, 404, 503)}
    print(fetch)
    assert fetch == {200: True, 404: True, 503: False}
    print("\nAll numbers of the lesson are right.")


if __name__ == "__main__":
    main()
