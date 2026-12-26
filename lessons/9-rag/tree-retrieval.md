---
id: 9-rag/tree-retrieval
title: Better RAG 7: tree and page-index retrieval
build: A table of contents that a program can walk. It shows a chooser the titles and summaries of one level, opens what was chosen, and reads whole sections, with no vector index.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["reading-a-benchmark-claim"]
widget: tree-retrieval
sources:
  - Sarthi et al., RAPTOR: Recursive Abstractive Processing for Tree-Organized Retrieval | https://arxiv.org/abs/2401.18059 | 2024-01-31
  - VectifyAI, PageIndex repository, README and release 0.8.13 | https://github.com/VectifyAI/PageIndex | opened 2026-12-26
  - VectifyAI, PageIndex Financial QA Benchmark | https://github.com/VectifyAI/pageindex-benchmarks/tree/main/financial-qa | opened 2026-12-26
---

You do not read a manual by comparing your question with all its paragraphs. You open the table of contents, pick a chapter, pick a section, and read that. **Tree retrieval** gives a program the same way in: the document becomes a tree of headings with short summaries, and a model decides which branch to open. In this lesson you build the tree and the walk, and you measure what the walk depends on.

### What runs on this page

- **Two long documents of an invented company**, a runbook and a leave policy, and 14 questions with known answers. They come from [the chunking lesson](#/l/9-rag/chunking).
- **No model ran.** The one-line summaries were written for this page, before any search was run on them. A real index asks a model to write them.
- **The chooser is a stand-in.** Where a real system asks a language model "which section would you open?", ours is a rule: it takes the entry that shares the most telling words with the question ([BM25](#/l/9-rag/keyword-search-bm25)). It does not know that "ill" and "sick" belong together. A model does. So our scores say **nothing about how well a model would choose**. They show what happens when a choice goes wrong.
- **Results from papers and vendors** are quoted, not repeated by us.

## Predict

The question is: *How many weeks of paid leave does an adopting parent get?* The walk first sees two entries:

- *Incident runbook. What the engineer on call does in the first hour of an incident: levels, doors, payments, codes, network, handover, closing.*
- *Leave policy. Every kind of time away from work: holidays, illness, children, care, death in the family, unpaid months.*

<predict-q id="p-turn" kind="choice">

The walk opens one entry per level. Suppose the chooser takes the runbook by mistake. What happens next?

- It notices in the runbook that nothing fits, and goes back
- <span data-correct>It picks the best section of the runbook and returns that</span>
- It returns nothing

<div slot="reveal">

**It returns the best section of the wrong document.** A plain walk never goes back. At each level it only compares the entries in front of it.

And this is what our rule really does with this question. It prefers the runbook, because that entry shares the words "does", "an" and "of" with the question.

</div>
</predict-q>

## Play

Choose a question and see which way the walk takes. Accent colour marks what was opened.

1. Start with *Payments failed. How long do I wait…* Two choices, one section, done.
2. Take *How many weeks of paid leave does an adopting parent get?* Where does it turn wrong? Then open **2 per level**.
3. Set the entries to **titles only**, then to **numbers only**. What is left to choose by?

<page-tree id="pt"></page-tree>

The player shows the same walk, one level at a time.

<flow-player flow="page-tree-walk" input-from="#pt" title="From the root to a section"></flow-player>

## The idea

The index is a [[document tree|document-tree]]. Each node has an id, a title, a summary, and its children. Each leaf is a **whole section**, as the author wrote it.

<figure class="hand-note">
<svg viewBox="0 0 460 206" role="img" aria-label="A tree: the handbook has two documents, the runbook and the leave policy. The runbook has the sections doors, payments and codes. The way to payments is marked.">
  <text x="180" y="28" font-size="18">Handbook</text>
  <path class="ink hl" d="M196 38 L118 66"/>
  <path class="ink" d="M236 38 L320 66"/>
  <text x="76" y="86" font-size="18">Runbook</text>
  <text x="284" y="86" font-size="18">Leave policy</text>
  <path class="ink" d="M92 96 L44 124"/>
  <path class="ink hl" d="M108 96 L124 124"/>
  <path class="ink" d="M126 96 L214 124"/>
  <text x="18" y="144" font-size="17">doors</text>
  <text x="92" y="144" font-size="17">payments</text>
  <text x="200" y="144" font-size="17">codes</text>
  <text x="284" y="124" font-size="16" class="soft">never opened,</text>
  <text x="284" y="146" font-size="16" class="soft">never paid for</text>
  <text x="12" y="190" font-size="17">at each level: read the entries, pick one, go down</text>
</svg>
</figure>

Compare it with what you built before:

| | Chunks and search | Tree and walk |
|---|---|---|
| **Unit** | A piece cut by size | A section with its heading |
| **How it is found** | Its text looks like the question | A reader judged its title and summary |
| **What you can show** | A score | The way taken: Runbook, then Payments fail |
| **Cost of a question** | One search | Several decisions by a model |
| **Needs** | Any text | Text with real structure |

A directory tree with good names is the closest thing you know. `ls` shows one level, and you do not read files to find out where to go. The comparison stops at one point: a directory name is exact, while a summary is somebody's view of what matters in a section. What it leaves out, the walk cannot see.

<predict-q id="p-menu" kind="number" answer="453" tolerance="80">

The two documents have 2,601 tokens. The 15 section titles with their one-line summaries: about how many tokens? (All token counts here are characters ÷ 4.)

<div slot="reveal">

**453**, about a sixth of the text. One section has 164 tokens on average. So even showing *all* entries and reading one section costs less than a quarter of reading everything. The longer the sections, the better this gets.

</div>
</predict-q>

## Code along

### Step 1: headings become a tree

In Markdown the number of `#` signs is the level. Keep a stack of the headings that are still open. When a new heading arrives, close every open one that is **not above** it. What is then on top is its parent.

<py-cell id="s1-tree" title="Step 1 · from text to tree" uses="handbook_long">
<script type="text/x-python" data-part="starter">
import re

def outline(text):
    root = {"title": "", "level": 0, "text": "", "nodes": []}
    open_nodes = [root]
    for line in text.split("\n"):
        heading = re.match(r"(#+) (.*)", line)
        if not heading:
            open_nodes[-1]["text"] += line + "\n"            # plain text belongs to the heading above it
            continue
        level = len(heading[1])
        while ____:                                          # close headings of the same or a deeper level
            open_nodes.pop()
        node = {"title": heading[2], "level": level, "text": "", "nodes": []}
        ____                                                 # hang it under its parent
        open_nodes.append(node)
    return root["nodes"]

def draw(nodes, depth=0):
    for node in nodes:
        print("   " * depth + node["title"], f"({len(node['text'].split())} words)")
        draw(node["nodes"], depth + 1)

draw(outline(LONG_DOCS["incident-runbook"]) + outline(LONG_DOCS["leave-policy"]))
</script>
<script type="text/x-python" data-part="solution">
import re

def outline(text):
    root = {"title": "", "level": 0, "text": "", "nodes": []}
    open_nodes = [root]
    for line in text.split("\n"):
        heading = re.match(r"(#+) (.*)", line)
        if not heading:
            open_nodes[-1]["text"] += line + "\n"            # plain text belongs to the heading above it
            continue
        level = len(heading[1])
        while open_nodes[-1]["level"] >= level:
            open_nodes.pop()
        node = {"title": heading[2], "level": level, "text": "", "nodes": []}
        open_nodes[-1]["nodes"].append(node)
        open_nodes.append(node)
    return root["nodes"]

def draw(nodes, depth=0):
    for node in nodes:
        print("   " * depth + node["title"], f"({len(node['text'].split())} words)")
        draw(node["nodes"], depth + 1)

draw(outline(LONG_DOCS["incident-runbook"]) + outline(LONG_DOCS["leave-policy"]))
</script>
<script type="text/x-python" data-part="check">
def _shape(nodes):
    return [(n["title"], _shape(n["nodes"])) for n in nodes]
_got = _shape(outline("# A\n## B\n### C\n## D\n# E"))
assert _got != [("A", [("B", [("C", [("D", [])])])]), ("E", [])], "D ended up under C. A new heading closes all open ones of the same or a deeper level: >= and not only ==."
assert _got, "The tree is empty. Append the node to the nodes of its parent: open_nodes[-1]['nodes'].append(node)."
assert _got == [("A", [("B", [("C", [])]), ("D", [])]), ("E", [])], f"For the headings A, B under A, C under B, D under A and E beside A, the tree is wrong. Yours: {_got}"
_t = outline(LONG_DOCS["leave-policy"])
assert len(_t) == 1 and len(_t[0]["nodes"]) == 7, f"The leave policy is one document with 7 sections. Yours: {len(_t)} at the top."
</script>
<div data-hint>The parent is the nearest open heading with a smaller level. So everything with a level that is equal or larger has to go.</div>
<div data-hint><code>while open_nodes[-1]["level"] &gt;= level:</code> and <code>open_nodes[-1]["nodes"].append(node)</code></div>
</py-cell>

No model, no vectors, a few milliseconds. This works because the source had headings. PDFs often do not: [parsing them](#/l/9-rag/parsing-pdfs) is where most of the work goes.

### Step 2: the menu

At each level the chooser sees a **menu**: id, title and summary of each child. The text itself must not be in it, or you pay for everything again. From here on, `TREE` is the same tree with ids and summaries added, and `NODES` finds a node by its id.

<py-cell id="s2-menu" title="Step 2 · what the chooser sees" uses="bm25,handbook_long,page_tree">
<script type="text/x-python" data-part="starter">
def menu(node, style="both"):
    lines = []
    for child in node["nodes"]:
        lines.append(f"[{____}] {card(child, style)}")          # card gives "title. summary"
    return ____

print(menu(TREE), "\n")
print(menu(NODES["incident-runbook"]), "\n")
both = sum(tokens(menu(doc)) for doc in TREE["nodes"])
everything = sum(tokens(text) for text in LONG_DOCS.values())
print(f"menus of both documents: about {both} tokens. The documents: {everything}")
</script>
<script type="text/x-python" data-part="solution">
def menu(node, style="both"):
    lines = []
    for child in node["nodes"]:
        lines.append(f"[{child['id']}] {card(child, style)}")
    return "\n".join(lines)

print(menu(TREE), "\n")
print(menu(NODES["incident-runbook"]), "\n")
both = sum(tokens(menu(doc)) for doc in TREE["nodes"])
everything = sum(tokens(text) for text in LONG_DOCS.values())
print(f"menus of both documents: about {both} tokens. The documents: {everything}")
</script>
<script type="text/x-python" data-part="check">
_m = menu(TREE)
assert isinstance(_m, str), f"The menu goes into a prompt, so it must be one text. Join the lines with a line break. Yours is a {type(_m).__name__}."
assert "[incident-runbook]" in _m and "[leave-policy]" in _m, f"Each line starts with the id in square brackets, so that a choice can name it. Yours starts: {_m[:60]!r}"
assert len(_m.split("\n")) == 2, f"The root has two children, so its menu has two lines. Yours has {len(_m.split(chr(10)))}."
assert "Nobody works on an incident for more than 6 hours" not in menu(NODES["incident-runbook"]), "The text of a section is in the menu. Show only the card."
</script>
<div data-hint>The chooser answers with an id, so the id must be visible: <code>child['id']</code>.</div>
<div data-hint><code>return "\n".join(lines)</code></div>
</py-cell>

With a real model, the menu goes into a prompt like this one, which we did not run:

```text
Question: How often is the payment certificate renewed?
These are the sections of "Incident runbook":
[incident-runbook/1] Before you start. Laptop, phone and console access. …
[incident-runbook/2] Decide the level. …
Reply with JSON: {"open": [ids of at most 2 sections that may hold the answer]}. If none fits, reply {"open": []}.
```

### Step 3: the walk

`choose(question, cards)` gets the cards of one level and returns ids, best first. Yours could call a model. Here it is the rule `by_words`. Your loop must not trust it: a model can return an id that is not on the menu.

<py-cell id="s3-walk" title="Step 3 · walk down" uses="bm25,handbook_long,page_tree" needs="s2-menu">
<script type="text/x-python" data-part="starter">
def navigate(tree, question, choose, width=1, style="both"):
    level, opened, seen, cost = [tree], [], [], 0
    while level:
        following = []
        for node in level:
            if ____:                                             # a leaf: nothing below it, so read it
                opened.append(node["id"])
                continue
            cost += tokens(menu(node, style))                    # we pay for every menu we show
            known = {child["id"]: child for child in node["nodes"]}
            picked = choose(question, {i: card(child, style) for i, child in known.items()})
            following += [known[i] for i in picked if ____][:width]
        seen += [node["id"] for node in following]
        level = following
    return opened, seen, cost

for q in LONG_QUESTIONS:
    opened, seen, cost = navigate(TREE, q["text"], by_words)
    found = holds([section_text(NODES[i]) for i in opened], q)
    print("found " if found else "MISSED", f"{q['text'][:52]:54}", " > ".join(seen) or "nothing opened")
print(score(TREE, by_words), "of", len(LONG_QUESTIONS))
</script>
<script type="text/x-python" data-part="solution">
def navigate(tree, question, choose, width=1, style="both"):
    level, opened, seen, cost = [tree], [], [], 0
    while level:
        following = []
        for node in level:
            if not node["nodes"]:
                opened.append(node["id"])
                continue
            cost += tokens(menu(node, style))                    # we pay for every menu we show
            known = {child["id"]: child for child in node["nodes"]}
            picked = choose(question, {i: card(child, style) for i, child in known.items()})
            following += [known[i] for i in picked if i in known][:width]
        seen += [node["id"] for node in following]
        level = following
    return opened, seen, cost

for q in LONG_QUESTIONS:
    opened, seen, cost = navigate(TREE, q["text"], by_words)
    found = holds([section_text(NODES[i]) for i in opened], q)
    print("found " if found else "MISSED", f"{q['text'][:52]:54}", " > ".join(seen) or "nothing opened")
print(score(TREE, by_words), "of", len(LONG_QUESTIONS))
</script>
<script type="text/x-python" data-part="check">
def _fixed(question, cards):
    return ["made-up/9"] + [i for i in ("incident-runbook", "incident-runbook/4") if i in cards]
try:
    _o, _s, _c = navigate(TREE, "x", _fixed)
except KeyError as e:
    raise AssertionError(f"The chooser returned the id {e}, which is not on the menu, and the walk crashed. Keep an id only if it is in known.")
assert _o == ["incident-runbook/4"], f"A chooser that names an unknown id first and then the right one should still end in incident-runbook/4. Yours opened {_o}. Drop unknown ids BEFORE you cut to width."
assert _s == ["incident-runbook", "incident-runbook/4"], f"The way should be runbook, then section 4. Yours: {_s}"
assert _c == 333, f"This walk shows two menus, 74 and 259 tokens. Yours counted {_c}."
assert score(TREE, by_words) == 9, f"With the rule, 9 of the 14 questions should be answered. Yours: {score(TREE, by_words)}."
</script>
<div data-hint>A leaf is a node whose list of children is empty.</div>
<div data-hint><code>if not node["nodes"]:</code> and <code>if i in known</code></div>
</py-cell>

**9 of 14**, and each answer comes with the way that led to it. Look at the five misses:

- **Adopting parent**: wrong document at the first choice.
- **SEV2, foster parent, "I am ill"**: the right document, then a neighbouring section.
- **Holiday**: the entry says "holidays", the question "holiday". For the rule these are different words, so nothing opens.

A model would hardly stumble over "holidays". It will stumble elsewhere, and the shape of the failure stays: one wrong turn, and the rest of the walk is careful work in the wrong place.

## Break it

<break-it id="b1">

**Experiment 1: worse signs.** The text of the documents stays the same. Only the entries change: first titles without summaries, then only "Section 1", "Section 2", as in many real files.

<predict-q id="b1-p" kind="number" answer="1" tolerance="1">

With titles and summaries the walk found 9 of 14. How many with titles only?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the signs, not the text" uses="bm25,handbook_long,page_tree">
<script type="text/x-python" data-part="starter">
for style in ("both", "titles", "numbers"):
    print(f"{style:8} {score(TREE, by_words, style=style):2} of 14    for example: {card(NODES['incident-runbook/7'], style)}")
</script>
</py-cell>

<div slot="why">

**1, and with numbers 0.** The answers are all still there, and nobody can find them.

Part of this is our rule. A model would guess that "How long may one engineer work" belongs to "Hand over", and do far better with titles. With numbers no chooser can do better than chance. The lesson that holds for both: **the walk sees only the entries.** If a tree search fails, read the menu before you blame the model. Could *you* have chosen right?

</div>
</break-it>

<break-it id="b2">

**Experiment 2: open two per level.** Back to full entries. To survive a wrong turn, open the best two at each level.

<predict-q id="b2-p" kind="number" answer="13" tolerance="1">

How many of the 14 questions are answered now?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a second chance, and its price" uses="bm25,handbook_long,page_tree">
<script type="text/x-python" data-part="starter">
everything = sum(tokens(text) for text in LONG_DOCS.values())
for width in (1, 2):
    menus = texts = 0
    for q in LONG_QUESTIONS:
        opened, seen, cost = navigate(TREE, q["text"], by_words, width)
        menus += cost
        texts += sum(tokens(section_text(NODES[i])) for i in opened)
    n = len(LONG_QUESTIONS)
    print(f"width {width}: {score(TREE, by_words, width):2} of {n}    tokens per question: menus {menus / n:.0f} + sections {texts / n:.0f}")
print(f"reading both documents in full: {everything}")
</script>
</py-cell>

<div slot="why">

**13.** Only "holiday" stays lost, because no entry shares a word with it, however many you open. The price: 853 tokens per question instead of 456. Reading everything costs 2,601.

This is a [[beam search|beam-search]]: keep the best few at each level instead of one. It repairs a chooser that is nearly right. It does not repair an entry that says nothing. A model has one more way out, which our rule lacks: it can read a section, see that it does not answer, and go back.

</div>
</break-it>

<figure class="hand-note">
<svg viewBox="0 0 460 138" role="img" aria-label="The same text with three kinds of entry: title and summary 9 of 14, title only 1 of 14, Section 7 none. Two per level: 13 of 14.">
  <text x="12" y="28" font-size="18">same text, other signs. our rule finds:</text>
  <text x="24" y="60" font-size="18">title + summary: 9 of 14</text>
  <text x="24" y="86" font-size="18">title only: 1</text>
  <text x="180" y="86" font-size="18">"Section 7": 0</text>
  <text x="24" y="120" font-size="18">title + summary, two per level: 13</text>
  <path class="ink hl" d="M22 128 Q160 134 304 127"/>
</svg>
</figure>

## In real models

What lasts:

- **Structure is information.** The author already grouped the text. Cutting it by size throws that away.
- **The entries are the index.** Titles and summaries decide what can be found. Test them like code.
- **A walk multiplies decisions.** Each level is one more chance to turn wrong, and one more request to wait for.
- **The way is evidence.** "Runbook, Payments fail" is something a person can check.

Two well-known systems build the tree from opposite ends:

| | PageIndex | RAPTOR |
|---|---|---|
| **Built from** | The document's own headings and layout | Chunks of 100 tokens, grouped by similar meaning. A model summarises each group, then the summaries are grouped again |
| **A parent is** | A chapter | A new text that never stood in the document |
| **Searched by** | A model that reasons over the entries | Similarity, over all levels at once |
| **Vectors** | None | At every node |

<right-now checked="2026-12-26">

**PageIndex**, open source under the MIT licence, release 0.8.13 of 15 December 2026. <claim-tag kind="documented"></claim-tag>

- Its claim: "similarity ≠ relevance", and "relevance requires reasoning".
- The tree is "extracted from the document layout without an LLM". A cheap model "only summarizes and refines it". For the model that searches, the advice is: "use the best model you can afford".
- Cost of the index: "about $0.001 per page".
- The local version handles "text-based PDFs". Scans need the cloud service.
- The company reports 98.7% on FinanceBench, a set of questions about financial reports, "vastly outperforming vector-based RAG".
- In its own later benchmark, 100 questions about 40 annual reports, the tree stays and what searches it changes. "Claude Haiku 5.5 from 68.3% to 88.7%", the same model, only by more reasoning.

All of these are the vendor's numbers about its own product. The last one fits our Experiment 1 from the other side: with the same tree, the chooser makes a difference of 20 points.

Sources: [repository](https://github.com/VectifyAI/PageIndex) · [benchmark](https://github.com/VectifyAI/pageindex-benchmarks/tree/main/financial-qa)

</right-now>

<catch-up id="reading-a-benchmark-claim">

In this lesson: 98.7% comes from the company that sells the product. Ask which vector search it was compared with, and who set it up.

</catch-up>

**What to do on Monday.** Take one long document that your users ask about. Print its headings with one line each. Then take ten real questions and choose a section yourself, from that list alone. Where you cannot choose, no model can.

## Go deeper

### Do you need to walk at all?

A walk hides most entries from the chooser. You can also put **all nodes of all levels into one list** and search that. RAPTOR's authors call it the [[collapsed tree|collapsed-tree]], and found: "The collapsed tree approach consistently performs better" than going down level by level. They tested this on 20 stories from one collection. Their reason: a search over all nodes "retrieves information that is at the correct level of granularity", so a broad question can take a chapter summary and a narrow one a paragraph.

Instead of a number of results, use a budget of tokens, since nodes differ in size. RAPTOR stops at 2,000 tokens.

<py-cell id="d1-flat" title="Exercise · one list, and a budget" uses="bm25,handbook_long,page_tree">
<script type="text/x-python" data-part="starter">
SECTIONS = {i: node for i, node in NODES.items() if "/" in i}

def collapsed(question, budget):
    """Rank all sections by entry and text together. Take them in order while they fit into the budget."""
    ranking = by_words(question, {i: card(node) + " " + node["text"] for i, node in SECTIONS.items()})
    taken, left = [], budget
    for i in ranking:
        size = tokens(section_text(SECTIONS[i]))
        if ____:
            taken.append(i)
            ____
    return taken

for budget in (150, 300, 600):
    answers = [collapsed(q["text"], budget) for q in LONG_QUESTIONS]
    right = sum(holds([section_text(NODES[i]) for i in taken], q) for taken, q in zip(answers, LONG_QUESTIONS))
    print(f"budget {budget}: {right:2} of 14, {sum(map(len, answers)) / 14:.1f} sections per question")
</script>
<script type="text/x-python" data-part="solution">
SECTIONS = {i: node for i, node in NODES.items() if "/" in i}

def collapsed(question, budget):
    """Rank all sections by entry and text together. Take them in order while they fit into the budget."""
    ranking = by_words(question, {i: card(node) + " " + node["text"] for i, node in SECTIONS.items()})
    taken, left = [], budget
    for i in ranking:
        size = tokens(section_text(SECTIONS[i]))
        if size <= left:
            taken.append(i)
            left -= size
    return taken

for budget in (150, 300, 600):
    answers = [collapsed(q["text"], budget) for q in LONG_QUESTIONS]
    right = sum(holds([section_text(NODES[i]) for i in taken], q) for taken, q in zip(answers, LONG_QUESTIONS))
    print(f"budget {budget}: {right:2} of 14, {sum(map(len, answers)) / 14:.1f} sections per question")
</script>
<script type="text/x-python" data-part="check">
for _q in LONG_QUESTIONS:
    _t = collapsed(_q["text"], 300)
    _sum = sum(tokens(section_text(NODES[i])) for i in _t)
    assert _sum <= 300, f"For '{_q['text'][:40]}' the sections have {_sum} tokens together, and the budget is 300. Take the size off what is left, and compare with what is left, not with the budget."
_right = sum(holds([section_text(NODES[i]) for i in collapsed(q["text"], 300)], q) for q in LONG_QUESTIONS)
assert _right == 13, f"With a budget of 300, 13 of the 14 questions should be answered. Yours: {_right}. A section that is too large is skipped, and a later, smaller one may still fit."
</script>
<div data-hint>Two things happen when a section is taken: it goes on the list, and the budget shrinks.</div>
<div data-hint><code>if size &lt;= left:</code> and <code>left -= size</code></div>
</py-cell>

With 300 tokens the plain search over whole sections answers **13 of 14**. That is as many as our walk with two per level, which spent 853 tokens. (150 tokens give only 2, because most sections do not fit.) Be careful with what that shows. The walk lost because its chooser is a rule about words, and it saw only the entries, while the flat search read the whole text. And there are only 14 questions and two documents. What it does show: **whole sections with their headings, in an ordinary search**, are the first thing to try. That is a tree used for cutting, not for walking.

When does a walk with a real model earn its price? When the question and the text share neither words nor general meaning, and the way needs knowledge of how such documents are built: "Is the company in legal trouble?" is answered in an annual report under "Legal proceedings", and perhaps in a note to the accounts.

### Depth: fewer tokens, more decisions

A flat list grows with the document. A tree shows only one menu per level. But every level is a decision that can fail.

<py-cell id="d2-depth" title="Exercise · how deep?" uses="bm25,handbook_long,page_tree">
<script type="text/x-python" data-part="starter">
def plan(sections, children, card_tokens=30, right=0.95):
    """For a tree with `children` entries per menu: levels, tokens of all menus on one way, chance of no wrong turn."""
    levels = 1
    while ____:                                  # not every section can be reached yet
        levels += 1
    return levels, levels * children * card_tokens, ____

for children in (1000, 32, 10, 4):
    levels, cost, chance = plan(1000, children)
    print(f"{children:4} entries per menu: {levels} levels, {cost:6,} tokens of menus, right to the end: {chance:.2f}")
</script>
<script type="text/x-python" data-part="solution">
def plan(sections, children, card_tokens=30, right=0.95):
    """For a tree with `children` entries per menu: levels, tokens of all menus on one way, chance of no wrong turn."""
    levels = 1
    while children ** levels < sections:
        levels += 1
    return levels, levels * children * card_tokens, right ** levels

for children in (1000, 32, 10, 4):
    levels, cost, chance = plan(1000, children)
    print(f"{children:4} entries per menu: {levels} levels, {cost:6,} tokens of menus, right to the end: {chance:.2f}")
</script>
<script type="text/x-python" data-part="check">
assert plan(1000, 1000)[0] == 1, "With 1,000 entries in one menu, one level is enough."
assert plan(1000, 10)[0] == 3, f"10 x 10 x 10 = 1,000, so 3 levels reach every section. Yours: {plan(1000, 10)[0]}. After n levels a way can end in children ** n sections."
assert plan(1001, 10)[0] == 4, "One section more than 1,000 needs a fourth level."
assert abs(plan(1000, 10)[2] - 0.95 ** 3) < 1e-9, f"Three choices, each right with 0.95: 0.95 ** 3 = 0.86. Yours: {plan(1000, 10)[2]:.2f}."
</script>
<div data-hint>Two levels with 10 entries each reach 10 × 10 sections.</div>
<div data-hint><code>while children ** levels &lt; sections:</code> and <code>right ** levels</code></div>
</py-cell>

The 0.95 and the 30 tokens are assumptions, and one number for every menu is a simplification: choosing among 1,000 entries is harder than among 4. Still, the two ends are clear. One menu of 1,000 entries costs 30,000 tokens per question. A tree with 4 entries per menu costs 600, but asks for five right choices in a row: 0.77. Between them, menus of 10 to 30 entries are a sensible start. With [prompt caching](#/l/9-rag/long-context-and-caching) the menus at the top, which every question reads, cost much less.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="1,000 sections. One menu: 30,000 tokens, one decision. Menus of ten: 900 tokens, three decisions, 0.86. Menus of four: 600 tokens, five decisions, 0.77.">
  <text x="12" y="28" font-size="18">1,000 sections. entries per menu:</text>
  <text x="24" y="62" font-size="18">1,000:  30,000 tokens, 1 choice</text>
  <text x="24" y="92" font-size="18">10:  900 tokens, 3 choices, 0.86</text>
  <path class="ink hl" d="M22 101 Q140 107 268 100"/>
  <text x="24" y="124" font-size="18">4:  600 tokens, 5 choices, 0.77</text>
  <text x="318" y="78" font-size="15" class="soft">if each choice</text>
  <text x="318" y="98" font-size="15" class="soft">is right 95 times</text>
  <text x="318" y="118" font-size="15" class="soft">in 100</text>
</svg>
</figure>

### RAPTOR: a tree for text without headings

Transcripts, novels and chats have no table of contents. RAPTOR makes one from below:

1. Cut the text into chunks of about 100 tokens and turn each into an [[embedding]].
2. Group chunks with similar embeddings. The grouping is **soft**: a chunk may belong to several groups.
3. Let a model summarise each group. The summaries are the next level.
4. Repeat with the summaries, until no more groups form.

The parents make the index bigger, but not by much. In the paper, a summary has on average 0.28 of the length of the texts under it. So the levels have 1, then 0.28, then 0.28² of the original length:

<py-cell id="d3-size" title="Look · how large does the tree get?" uses="bm25,handbook_long,page_tree">
<script type="text/x-python" data-part="starter">
ratio = 0.28                                    # RAPTOR, appendix C: summary length / length of its children
total = 0
for level in range(5):
    share = ratio ** level
    total += share
    print(f"level {level}: {share:.3f} of the text, together {total:.3f}")
print("never more than", round(1 / (1 - ratio), 3))
</script>
</py-cell>

At most 39% more text to store and embed, if each chunk is in one group. Soft groups count some chunks twice, so expect more. The model must read every level once, which is why building is dearer than plain chunking.

What do you get? In the paper's tests, "between 18.5% to 57% of the retrieved nodes come from non-leaf nodes". So the summaries were used, not only stored. What do you risk? A parent is text that a model wrote. The authors checked a sample and found that "about 4% of the summaries contained minor hallucinations". They saw no effect on their answers. For [citations](#/l/9-rag/citations), still go down to the original: quote a leaf, never a summary.

### The same thing as two tools

You can give an agent the tree as [tools](#/l/8-building/tool-calling) instead of writing the walk yourself. PageIndex offers two functions of this kind: one returns the structure ("titles, page ranges, summaries; no text"), the other the text of given pages. The model then decides how often to look, and can go back. This is [agentic search](#/l/9-rag/agentic-search) with a table of contents where that lesson had a search box, and close to [reading files with grep](#/l/9-rag/file-search-with-grep), where the tree is your folders. Give it the same limits: a number of calls and a number of tokens.

### Common bugs

| What you see | Look at |
|---|---|
| The right section is never opened | Its entry. Does it name what the question asks for, such as the numbers in a table? |
| Everything hangs under one node | Heading levels in the source jump, or all headings are bold text. Print the tree |
| One leaf has 40 pages | Split it by paragraphs or pages below the heading, or one choice brings back the whole chapter |
| The answer is cut in half | It continues on the first page of the next node. PageIndex stores first and last page per node, and neighbours may share a page |
| Good on one document, poor on 5,000 | The first menu has 5,000 entries. Choose the document by ordinary search, then walk inside it |
| Old answers after an edit | The section was changed and its summary was not. Hash each section, write its summary again, and that of its parents |

With several of these at once, repair in the order the walk meets them. First the titles and summaries of the first menu, then stale summaries, then the oversized leaf. Only after that, try two per level or let the model go back: opening more does not repair an entry that says nothing.

### Which one, when?

| Your documents | Start with |
|---|---|
| Many short pages | [Hybrid search](#/l/9-rag/hybrid-search). There is no tree to walk |
| A few long ones with real headings | Sections as chunks. If that fails on questions that need judgement, a walk with a good model |
| Long, without headings, and broad questions | RAPTOR, or a summary per document |
| Fits into one request | [Everything in the prompt](#/l/9-rag/long-context-and-caching), cached |
| Facts that link documents | [A graph](#/l/9-rag/graphrag) |

One more number decides: time. An ordinary search is one lookup. A walk is one request to a model per level, one after the other. If your users wait for a chat answer, measure that first.

### Interview questions

**What is vectorless RAG?** Retrieval without embeddings. The document is kept as a tree of sections with short summaries, and a model reads the entries and chooses what to open. The index is cheap, and the thinking happens at question time.

**Where does it fail?** At a wrong turn high up, when entries do not say what a section holds, and when there is no real structure. I would open two or three branches, let the model go back, and test the entries with labelled questions.

**RAPTOR and PageIndex both use trees. What is different?** RAPTOR builds parents from below, by grouping similar chunks and summarising them, and searches all levels by similarity. PageIndex takes the structure of the document from above, and a model walks it.

**A vendor shows 98.7% on a benchmark. What do you ask?** Who ran it, which baseline and how well it was tuned, which model did the choosing, what a question cost and how long it took. Then I run 50 of my own questions against sections in hybrid search.

**How do you find out whether to blame the tree or the model?** Give the menu to a person. If they choose right and the model does not, it is the model. If they cannot choose, it is the entry.

### Harder exercises

1. Let the walk go back: if the opened section shares no word with the question except the most common ones, try the second entry. Which of the five misses does that repair, and what does it cost?
2. Rewrite one summary so that "holiday" is found. Then write a check that fails when an entry shares no word with any of its test questions.
3. Combine: choose the document by a search over full texts, then walk inside it. How many of 14, with one section opened?
4. Split "Lockers lose the network" into a node per table row. What should the entry of a row say, and which question gets cheaper?

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A tree walk opens one branch per level and returns a section of the wrong document. Why did nothing stop it?

<div slot="answer">

A plain walk only compares the entries of the level it is on, and never goes back. Open two per level, let a model read and return, or search all nodes at once.

</div>
</recall-q>
<recall-q id="r2">

The text stayed the same and the score fell from 9 to 1 of 14. What had changed, and what follows?

<div slot="answer">

The entries: titles without summaries. The walk sees only the entries, so they are the real index. A model would do better than our rule with titles, but not with "Section 7".

</div>
</recall-q>
<recall-q id="r3">

What is a collapsed tree, and why may it beat a walk?

<div slot="answer">

All nodes of all levels in one list, searched at once within a budget of tokens. No early wrong turn can hide the right node, and a broad question can take a summary while a narrow one takes a section.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="raptor-paper,pageindex-repo,pageindex-financial-qa"></res-list>
