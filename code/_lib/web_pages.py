"""Four small web pages of an invented company, and what a page cleaner needs: blocks, a rule, a score, robots rules.

We wrote the pages by hand for the lesson "Getting data in 3: web pages". Nothing is downloaded.
widgets/web-pages.js reads PAGES, BODY and FACTS from this file and ports read_blocks and keep.
If you change them here, change the port too. Inside a page there is no backslash and no triple quote.
"""
import json
import re
from html.parser import HTMLParser

PAGES = {
"returns": """<!doctype html>
<html><head><title>Return a parcel | Brindle Lockers</title>
<style>.nav a { color: teal }</style>
<script>window.settings = {"menu": ["Home", "Prices"], "visitor": 48213, "test": "blue button"};</script></head>
<body>
<div class="nav"><ul><li><a href="/">Home</a></li><li><a href="/help">Help</a></li><li><a href="/prices">Prices</a></li><li><a href="/map">Find a locker</a></li><li><a href="/login">Log in</a></li></ul></div>
<div class="cookies"><p>We use cookies to remember your language and to count visits. You can change this at any time in your settings.</p></div>
<div class="c1">
<h1>Return a parcel through a locker</h1>
<div>You can send a parcel back from <b>any</b> Brindle locker. The shop gives you a code of six digits, so there is nothing to print.</div>
<div>Enter the code on the screen, and an empty door opens. Put the parcel in, and close the door until it clicks.</div>
<div>The shop pays for a return within 30 days. After that, a return costs 4 euros, as our <a href="/prices">price page</a> says.</div>
</div>
<div class="more"><p>Read next</p><ul>
<li><a href="/help/neighbour">How to collect a parcel for a neighbour or a friend</a></li>
<li><a href="/help/too-big">What happens when a parcel does not fit into the locker</a></li></ul></div>
<div class="news"><p>Get our news every month. One email, no advertising, and you can stop it whenever you like.</p></div>
<div class="foot"><p>&copy; 2026 Brindle Lockers</p><a href="/terms">Terms</a> <a href="/privacy">Privacy</a></div>
</body></html>""",
"opening": """<!doctype html>
<html><head><title>When are the lockers open? | Brindle Lockers</title>
<style>.nav a { color: teal }</style></head>
<body>
<div class="nav"><ul><li><a href="/">Home</a></li><li><a href="/help">Help</a></li><li><a href="/prices">Prices</a></li><li><a href="/map">Find a locker</a></li><li><a href="/login">Log in</a></li></ul></div>
<div class="cookies"><p>We use cookies to remember your language and to count visits. You can change this at any time in your settings.</p></div>
<div class="c1">
<h1>When are the lockers open?</h1>
<p>Lockers outdoors are open day and night, also on public holidays.</p>
<p>Lockers inside a station close with the station, usually at midnight.</p>
<p>When it freezes hard, a door can stick. Press the help button, and the desk opens the door from afar within 5&nbsp;minutes.</p>
</div>
<div class="news"><p>Get our news every month. One email, no advertising, and you can stop it whenever you like.</p></div>
<div class="foot"><p>&copy; 2026 Brindle Lockers</p><a href="/terms">Terms</a> <a href="/privacy">Privacy</a></div>
</body></html>""",
"prices": """<!doctype html>
<html><head><title>Prices | Brindle Lockers</title>
<style>.nav a { color: teal }</style></head>
<body>
<div class="nav"><ul><li><a href="/">Home</a></li><li><a href="/help">Help</a></li><li><a href="/prices">Prices</a></li><li><a href="/map">Find a locker</a></li><li><a href="/login">Log in</a></li></ul></div>
<div class="cookies"><p>We use cookies to remember your language and to count visits. You can change this at any time in your settings.</p></div>
<div class="c1">
<h1>What does a locker cost?</h1>
<p>The first 3 days are free.</p>
<table><tr><td>Small door</td><td>2 euros a day</td></tr><tr><td>Large door</td><td>5 euros a day</td></tr></table>
<p>We keep a parcel for 14 days at most, and then it goes back to the sender.</p>
</div>
<div class="news"><p>Get our news every month. One email, no advertising, and you can stop it whenever you like.</p></div>
<div class="foot"><p>&copy; 2026 Brindle Lockers</p><a href="/terms">Terms</a> <a href="/privacy">Privacy</a></div>
</body></html>""",
"status": """<!doctype html>
<html><head><title>Status | Brindle Lockers</title></head>
<body>
<div id="app"></div>
<noscript>This page needs JavaScript. Please switch it on in your browser and load it again.</noscript>
<script>window.data = {"note": "The lockers at North Station are closed until 3 March."};
document.getElementById("app").textContent = window.data.note;</script>
</body></html>""",
}

# The blocks that a person would call the content. We marked them by hand.
BODY = json.loads(r"""{
"returns": ["Return a parcel through a locker",
  "You can send a parcel back from any Brindle locker. The shop gives you a code of six digits, so there is nothing to print.",
  "Enter the code on the screen, and an empty door opens. Put the parcel in, and close the door until it clicks.",
  "The shop pays for a return within 30 days. After that, a return costs 4 euros, as our price page says."],
"opening": ["When are the lockers open?",
  "Lockers outdoors are open day and night, also on public holidays.",
  "Lockers inside a station close with the station, usually at midnight.",
  "When it freezes hard, a door can stick. Press the help button, and the desk opens the door from afar within 5 minutes."],
"prices": ["What does a locker cost?", "The first 3 days are free.", "Small door 2 euros a day", "Large door 5 euros a day",
  "We keep a parcel for 14 days at most, and then it goes back to the sender."],
"status": ["The lockers at North Station are closed until 3 March."]
}""")

# What people will ask about. A fact survives when it is in the cleaned text, word for word.
FACTS = json.loads(r"""{
"returns": ["The shop pays for a return within 30 days.", "a return costs 4 euros"],
"opening": ["Lockers inside a station close with the station, usually at midnight.", "the desk opens the door from afar within 5 minutes"],
"prices": ["The first 3 days are free.", "Small door 2 euros a day", "Large door 5 euros a day", "We keep a parcel for 14 days at most"],
"status": ["The lockers at North Station are closed until 3 March."]
}""")

NOT_SHOWN = {"script", "style", "title"}
NEW_BLOCK = {"p", "div", "li", "ul", "h1", "h2", "h3", "tr", "table", "br", "body", "noscript"}


class BlockReader(HTMLParser):
    """Walks through a page and collects blocks: {"text", "words", "linked"}. linked = words inside <a>."""

    def __init__(self):
        super().__init__()                     # turns &copy; and &nbsp; into characters for us
        self.blocks, self.text, self.linked = [], "", ""
        self.skip = self.link = 0              # how deep we are inside <script> and co., and inside <a>

    def handle_starttag(self, tag, attrs):
        self.skip += tag in NOT_SHOWN
        self.link += tag == "a"
        if tag in NEW_BLOCK:
            self.end_block()
        elif tag in ("td", "th"):
            self.text += " "                   # two cells are two words

    def handle_endtag(self, tag):
        self.skip -= tag in NOT_SHOWN
        self.link -= tag == "a"
        if tag in NEW_BLOCK:
            self.end_block()

    def handle_data(self, data):
        if not self.skip:
            self.text += data
            if self.link:
                self.linked += data + " "

    def end_block(self):
        text = " ".join(self.text.split())
        if text:
            self.blocks.append({"text": text, "words": len(text.split()), "linked": len(self.linked.split())})
        self.text = self.linked = ""


def read_blocks(html):
    reader = BlockReader()
    reader.feed(html)
    reader.close()
    reader.end_block()
    return reader.blocks


def keep(block, min_words=8, max_linked=0.5):
    return block["words"] >= min_words and block["linked"] / block["words"] <= max_linked


def score(kept, page):
    """Counted in words. precision: how much of the kept text is content. recall: how much of the content was kept."""
    kept_words = sum(b["words"] for b in kept)
    body_words = sum(len(t.split()) for t in BODY[page])
    good = sum(b["words"] for b in kept if b["text"] in BODY[page])
    text = "\n".join(b["text"] for b in kept)
    return {"precision": good / kept_words if kept_words else 1.0, "recall": good / body_words,
            "facts": sum(fact in text for fact in FACTS[page])}


def repeated_texts(pages, at_least=2):
    """The texts of blocks that stand on two or more pages of one site."""
    seen = {}
    for html in pages.values():
        for text in {b["text"] for b in read_blocks(html)}:
            seen[text] = seen.get(text, 0) + 1
    return {text for text, count in seen.items() if count >= at_least}


ROBOTS = """
User-agent: *
Allow: /help/
Disallow: /help/drafts/
Disallow: /login
"""


def read_rules(robots):
    """The Allow and Disallow lines of a file with one group, as [("allow", "/help/"), ...]."""
    pairs = re.findall(r"^(allow|disallow):[ \t]*(\S+)", robots, re.M | re.I)
    return [(kind.lower(), path) for kind, path in pairs]


def allowed(rules, path):
    """RFC 9309: the longest matching rule decides, and Allow wins a tie. No match: allowed."""
    hits = [(len(rule), kind == "allow") for kind, rule in rules if path.startswith(rule)]
    return max(hits)[1] if hits else True
