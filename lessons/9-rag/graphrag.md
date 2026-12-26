---
id: 9-rag/graphrag
title: Better RAG 6: GraphRAG
build: A small graph of facts from 12 notes, a walk that collects the facts around a name, and a count that answers a question no single chunk can.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["token-pricing"]
widget: graphrag
sources:
  - Edge et al., From Local to Global: A GraphRAG Approach to Query-Focused Summarization (v2) | https://arxiv.org/abs/2404.16130 | 2025-02-19
  - Xu et al. (LinkedIn), Retrieval-Augmented Generation with Knowledge Graphs for Customer Service Question Answering | https://arxiv.org/abs/2404.17723 | 2024-05-06
  - Han et al., RAG vs. GraphRAG: A Systematic Evaluation and Key Insights | https://arxiv.org/abs/2502.11371 | 2026-11-07
  - Microsoft, GraphRAG repository, README | https://github.com/microsoft/graphrag | opened 2026-12-26
  - Microsoft, GraphRAG documentation | https://microsoft.github.io/graphrag/ | opened 2026-12-26
  - Microsoft Research, LazyGraphRAG | https://www.microsoft.com/en-us/research/blog/lazygraphrag-setting-a-new-standard-for-quality-and-cost/ | 2024-11-25
  - Traag et al., From Louvain to Leiden | https://arxiv.org/abs/1810.08473 | 2019-10-30
---

Search returns chunks that look like the question. Some answers are not in any chunk: they are in the **links between** chunks, or in a count over all of them. GraphRAG reads the documents once in advance, writes down who is linked to what, and answers from those links. In this lesson you build the graph, walk it, and find out what the reading costs and where it breaks.

### What runs on this page

- **12 short notes of an invented company**, 274 tokens in all (characters ÷ 4).
- **No model ran.** In a real system a language model reads each chunk and writes the facts. Here the 20 facts are labels, written for this page together with the notes. So our graph is cleaner than a real one. The two experiments put common damage back.
- **The graph, the walks and the counts** are computed by your code.
- **Results from papers and vendors** are quoted, not repeated by us.

## Predict

Three of the 12 notes:

- *Mill Lane, 9 March. Two doors stuck after a night of frost. Put in a new L-9 latch on both.*
- *Parts for doors. The L-9 latch is made by Corvin Metals. The L-7 latch is made by Dorn.*
- *Contracts. Halden Electric gives a warranty of 3 years. Corvin Metals Ltd gives 1 year. Dorn gives 2 years.*

<predict-q id="p-notes" kind="number" answer="3">

Someone asks: "How long is the warranty on the latches that stuck in Mill Lane?" How many of these notes do you need?

<div slot="reveal">

**All 3.** Mill Lane leads to the L-9 latch, the latch to Corvin Metals, and Corvin Metals to 1 year. The last note holds the answer, but it says nothing about Mill Lane or latches. A search with the question ranks it only sixth of 12, as you will see.

This is a [[multi-hop question|multi-hop-question]]: one fact is needed to find the next.

</div>
</predict-q>

## Play

Every name in the notes is a dot, every fact is a line. Pick a place and choose how many lines to follow.

1. Start at **Mill Lane**. How many steps until a warranty lights up?
2. Untick **merge the two spellings**. What happens to that answer?
3. Tick it again and go to 4 and 5 steps. Watch the number of notes.

<note-graph id="ng"></note-graph>

The player takes your settings and walks one step at a time.

<flow-player flow="note-graph-walk" input-from="#ng" title="A walk through the notes"></flow-player>

## The idea

A **[[knowledge graph|knowledge-graph]]** is a set of facts of the form *name, relation, name*:

`Mill Lane --visit about--> L-9 latch`

The names are called [[entities|entity-extraction]]: things that exist outside the sentence, such as a place, a part or a company. If you know databases: it is one table with the columns `subject, relation, object, source`. The fourth column matters. It says from which chunk the fact came, so an answer can show its [source](#/l/9-rag/citations).

<figure class="hand-note">
<svg viewBox="0 0 460 168" role="img" aria-label="Three notes become one chain: Mill Lane, L-9 latch, Corvin Metals, 1 year. Each link comes from a different note.">
  <text x="12" y="28" font-size="18">three notes, one chain</text>
  <text x="12" y="80" font-size="18">Mill Lane</text>
  <path class="ink" d="M88 74 H124 M116 68 L126 74 L116 80"/>
  <text x="134" y="80" font-size="18">L-9 latch</text>
  <path class="ink" d="M210 74 H246 M238 68 L248 74 L238 80"/>
  <text x="256" y="80" font-size="18">Corvin Metals</text>
  <path class="ink" d="M366 74 H396 M388 68 L398 74 L388 80"/>
  <text x="406" y="80" font-size="18">1 year</text>
  <path class="ink hl" d="M404 90 Q426 96 452 89"/>
  <text x="80" y="112" font-size="15" class="soft">visit note</text>
  <text x="200" y="112" font-size="15" class="soft">parts list</text>
  <text x="358" y="112" font-size="15" class="soft">contracts</text>
  <text x="12" y="152" font-size="17">each link remembers the note it came from</text>
</svg>
</figure>

GraphRAG has two halves:

| When | What happens |
|---|---|
| **Before any question** | A model reads every chunk and writes facts. Your code joins facts about the same name into one graph |
| **At question time** | Find the names in the question, collect the facts around them, and give those facts, with their notes, to the model that answers |

Here is what [keyword search](#/l/9-rag/keyword-search-bm25) does with the two questions of this lesson. `needs` are the notes that a full answer rests on.

<py-cell id="i-search" title="Look · search and the two questions" uses="bm25,visit_graph">
<script type="text/x-python" data-part="starter">
index = build_index(NOTES)
for q in ASKED:
    ranking = [note for note, score in search(q["text"], index)]
    top = ranking[:3]
    print(q["text"])
    print("  first three:", top)
    print("  needed     :", q["needs"])
    print("  covered    :", len(set(top) & set(q["needs"])), "of", len(q["needs"]))
print("\nrank of 'contracts' for the first question:", [n for n, _ in search(ASKED[0]["text"], index)].index("contracts") + 1)
</script>
</py-cell>

The two misses are different.

- **The warranty question** needs a chain. More results, [better ranking](#/l/9-rag/reranking) or a model that [searches several times](#/l/9-rag/agentic-search) could still save it.
- **"Whose parts were our visits about, in the most places?"** needs 10 of the 12 notes. No ranking fits ten notes into three places. This is a question about the *collection*, not about a passage.

<predict-q id="p-count" kind="choice">

You could give the model all 12 notes instead. When does that stop working?

- It never works, because models cannot count
- <span data-correct>When the notes no longer fit in one request, or cost too much per question</span>
- As soon as there are two companies in the notes

<div slot="reveal">

**When they no longer fit or cost too much.** For 274 tokens, send everything and build nothing. [Long context and caching](#/l/9-rag/long-context-and-caching) works out that border. A graph is for collections beyond it. We keep ours tiny so that you can check it by eye.

</div>
</predict-q>

## Code along

`FACTS` holds the 20 facts as `[subject, relation, object, note]`. `ALIASES` says which spellings mean the same company.

### Step 1: facts become a graph

Store each fact at **both** of its names. The parts list says "the latch is made by Corvin", and you will also want to go from Corvin to the latch.

<py-cell id="s1-build" title="Step 1 · build the graph" uses="visit_graph">
<script type="text/x-python" data-part="starter">
def build(facts, aliases):
    graph = {}
    for subject, relation, obj, note in facts:
        subject, obj = aliases.get(subject, subject), ____          # one company, one name
        fact = (subject, relation, obj, note)
        graph.setdefault(subject, []).append((obj, fact))
        ____                                                        # the same fact, from the other end
    return graph

graph = build(FACTS, ALIASES)
print(len(FACTS), "facts,", len(graph), "names")
for neighbour, fact in graph["Corvin Metals"]:
    print("Corvin Metals is next to", neighbour, "because of", fact)
</script>
<script type="text/x-python" data-part="solution">
def build(facts, aliases):
    graph = {}
    for subject, relation, obj, note in facts:
        subject, obj = aliases.get(subject, subject), aliases.get(obj, obj)
        fact = (subject, relation, obj, note)
        graph.setdefault(subject, []).append((obj, fact))
        graph.setdefault(obj, []).append((subject, fact))
    return graph

graph = build(FACTS, ALIASES)
print(len(FACTS), "facts,", len(graph), "names")
for neighbour, fact in graph["Corvin Metals"]:
    print("Corvin Metals is next to", neighbour, "because of", fact)
</script>
<script type="text/x-python" data-part="check">
_g = build([["a", "likes", "b", "n1"], ["B", "likes", "c", "n2"]], {"B": "b"})
assert "b" in _g and "a" in [n for n, _ in _g["b"]], f"From b you should get back to a. Store the fact at the object too: graph.setdefault(obj, []).append((subject, fact)). Yours: {_g}"
assert "B" not in _g, "The name B is an alias of b and should not be in the graph."
_h = build([["a", "likes", "B", "n1"], ["b", "likes", "c", "n2"]], {"B": "b"})
assert "B" not in _h, "An alias can also stand on the object side. Use aliases.get(obj, obj)."
assert _g["b"][0][1] == ("a", "likes", "b", "n1"), f"Keep the fact as it was, with its direction, at both ends. Yours: {_g['b'][0]}"
assert len(build(FACTS, ALIASES)) == 17, f"The 20 facts name 17 things. Yours: {len(build(FACTS, ALIASES))}."
</script>
<div data-hint>The object gets the same treatment as the subject: look it up in <code>aliases</code>, and keep it if it is not there.</div>
<div data-hint><code>graph.setdefault(obj, []).append((subject, fact))</code></div>
</py-cell>

Joining the spellings of one thing is called [[entity resolution|entity-resolution]]. Here it is a table with one row. Experiment 1 shows why it deserves more care than that.

### Step 2: walk

Start at a name and follow links, all one-step neighbours first, then all two-step neighbours. That is breadth-first search. For each name, remember how you got there: the way back is your evidence.

<py-cell id="s2-walk" title="Step 2 · everything within a few steps" uses="visit_graph" needs="s1-build">
<script type="text/x-python" data-part="starter">
def walk(graph, start, hops):
    found = {start: (0, None, None)}                      # name: (steps away, the name before it, the fact between)
    edge = [start]
    for hop in range(1, hops + 1):
        following = []
        for name in edge:
            for neighbour, fact in graph.get(name, []):
                if ____:                                  # not seen before
                    found[neighbour] = ____
                    following.append(neighbour)
        edge = following
    return found

found = walk(graph, "Mill Lane", 3)
for name, (steps, before, fact) in found.items():
    print(steps, name)
print("\nthe way to the answer:")
show(path(found, "1 year"))
print("notes collected:", notes_of(found))
</script>
<script type="text/x-python" data-part="solution">
def walk(graph, start, hops):
    found = {start: (0, None, None)}                      # name: (steps away, the name before it, the fact between)
    edge = [start]
    for hop in range(1, hops + 1):
        following = []
        for name in edge:
            for neighbour, fact in graph.get(name, []):
                if neighbour not in found:
                    found[neighbour] = (hop, name, fact)
                    following.append(neighbour)
        edge = following
    return found

found = walk(graph, "Mill Lane", 3)
for name, (steps, before, fact) in found.items():
    print(steps, name)
print("\nthe way to the answer:")
show(path(found, "1 year"))
print("notes collected:", notes_of(found))
</script>
<script type="text/x-python" data-part="check">
_f = walk(graph, "Mill Lane", 3)
assert _f["Mill Lane"] == (0, None, None), "The start was reached again and written over. Skip names that are already in found."
assert "1 year" in _f, f"Three steps from Mill Lane you should reach '1 year'. Yours reached {list(_f)}."
assert _f["L-9 latch"][0] == 1 and _f["1 year"][0] == 3, f"The latch is 1 step away and the warranty 3. Yours: {_f['L-9 latch'][0]} and {_f['1 year'][0]}. Store hop, not hops."
assert _f["1 year"][1] == "Corvin Metals", f"The name before '1 year' is Corvin Metals. Yours: {_f['1 year'][1]}. Store (hop, name, fact)."
assert len(walk(graph, "Mill Lane", 1)) == 3, "With one step you should have the start and its two neighbours."
</script>
<div data-hint>Without the test, a walk goes back and forth between two names for ever, or at least for as many steps as you allow.</div>
<div data-hint><code>if neighbour not in found:</code> and <code>found[neighbour] = (hop, name, fact)</code></div>
</py-cell>

Three facts, three notes, one answer with its evidence. The word "warranty" never had to look like "Mill Lane".

But look at the last line: the walk collected 7 notes, and the answer needed 3. Experiment 2 comes back to this.

### Step 3: the question about everything

"Whose parts were our visits about, in the most places?" has no start. It is a count over the whole graph. Join each visit to the maker of its part, and count **places**, not visits.

<py-cell id="s3-count" title="Step 3 · a count over all notes" uses="visit_graph">
<script type="text/x-python" data-part="starter">
def places_per_maker(facts, aliases):
    made_by = {part: aliases.get(maker, maker) for part, relation, maker, _ in facts if relation == "made by"}
    places = {}
    for place, relation, part, note in facts:
        if relation == "visit about":
            places.setdefault(____, set()).add(____)
    return {maker: len(names) for maker, names in places.items()}

counts = places_per_maker(FACTS, ALIASES)
for maker, n in sorted(counts.items(), key=lambda pair: -pair[1]):
    print(f"{maker:16} {n} places")
</script>
<script type="text/x-python" data-part="solution">
def places_per_maker(facts, aliases):
    made_by = {part: aliases.get(maker, maker) for part, relation, maker, _ in facts if relation == "made by"}
    places = {}
    for place, relation, part, note in facts:
        if relation == "visit about":
            places.setdefault(made_by[part], set()).add(place)
    return {maker: len(names) for maker, names in places.items()}

counts = places_per_maker(FACTS, ALIASES)
for maker, n in sorted(counts.items(), key=lambda pair: -pair[1]):
    print(f"{maker:16} {n} places")
</script>
<script type="text/x-python" data-part="check">
_c = places_per_maker(FACTS, ALIASES)
assert "P-4 board" not in _c, "You grouped by part. The question asks for the maker: made_by[part]."
assert _c.get("Halden Electric") != 5, "5 is the number of visits. University had two of them. The question asks for places, so put the place into the set, not the note."
assert _c == {"Corvin Metals": 2, "Halden Electric": 4, "Dorn": 1}, f"Expected Halden Electric 4, Corvin Metals 2, Dorn 1. Yours: {_c}"
</script>
<div data-hint>The visit names a part. <code>made_by</code> turns a part into its maker.</div>
<div data-hint><code>places.setdefault(made_by[part], set()).add(place)</code></div>
</py-cell>

**Halden Electric, in 4 of 5 places.** No note says this. Not one visit note even names a maker. You got it because the facts were in columns, and a count over columns is something code does exactly.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="Two kinds of question. About a name: start there and walk. About everything: no start, count or summarise the whole graph.">
  <text x="12" y="34" font-size="19">about one name</text>
  <path class="ink" d="M152 28 H196 M186 21 L198 28 L186 35"/>
  <text x="210" y="34" font-size="19">start there and walk</text>
  <text x="12" y="80" font-size="19">about everything</text>
  <path class="ink" d="M152 74 H196 M186 67 L198 74 L186 81"/>
  <text x="210" y="80" font-size="19">count, or summarise</text>
  <path class="ink hl" d="M208 90 Q290 97 372 89"/>
  <text x="12" y="128" font-size="16" class="soft">top-3 search can do neither: it returns passages</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: two spellings.** The contracts note says "Corvin Metals Ltd". The parts list says "Corvin Metals". Leave the alias table empty and ask for the warranty again, with as many steps as you like.

<predict-q id="b1-p" kind="choice">

What does the walk from Mill Lane find within 5 steps?

- 1 year, but by a longer way
- No warranty at all
- <span data-correct>A warranty of 3 years</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · one company, two names" uses="visit_graph">
<script type="text/x-python" data-part="starter">
split = build(FACTS, {})                                  # no aliases
print(len(split), "names instead of", len(build(FACTS, ALIASES)))
for hops in (3, 4, 5):
    found = walk(split, "Mill Lane", hops)
    print(hops, "steps:", [name for name in found if KIND[name] == "warranty"] or "no warranty")
print()
show(path(walk(split, "Mill Lane", 5), "3 years"))
</script>
</py-cell>

<div slot="why">

**3 years, which is wrong.** The right way ends at Corvin Metals, because its warranty hangs on another name. With more steps, the walk goes another way: Mill Lane – L-9 latch – Harbour Street, which also had a stuck L-9 latch – P-4 board, which Harbour Street got on another visit – Halden Electric, its maker – 3 years. Each fact on that path is true. The path does not answer the question.

An empty result would have been the better failure. A model that receives this path may write "3 years" with a source.

The GraphRAG paper says about its own experiments: "our analysis uses exact string matching for entity matching". The authors add that "GraphRAG is generally resilient to duplicate entities", because duplicates usually end up in the same group and are summarised together. That helps for summaries. For a chain of facts, a split name is a broken bridge.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: more steps, to be safe.** Names are merged again. You do not know how long the chain will be, so you allow 4 steps instead of 3.

<predict-q id="b2-p" kind="number" answer="10" tolerance="1">

How many of the 12 notes does a walk of 4 steps from Mill Lane collect?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the whole graph is nearby" uses="visit_graph">
<script type="text/x-python" data-part="starter">
graph = build(FACTS, ALIASES)
for hops in range(1, 6):
    found = walk(graph, "Mill Lane", hops)
    print(f"{hops} steps: {len(found):2} of {len(graph)} names, {len(notes_of(found)):2} of {len(NOTES)} notes")
print("\nlinks per name:", sorted(((len(links), name) for name, links in graph.items()), reverse=True)[:5])
</script>
</py-cell>

<div slot="why">

**10 of 12.** One more step, and the walk returns nearly everything. That is no longer retrieval. The names with many links do it: BX-210 connects three places that have nothing else in common. Real graphs have far stronger ones, such as your own company's name or a country.

Three cures: close such names, so that a walk may reach them but not pass through. Rank the collected facts against the question and keep a fixed budget of tokens. Or say **which** relations to follow, and in which order. You build the last one in Go deeper: it brings exactly 3 notes.

</div>
</break-it>

## In real models

What lasts:

- **Ask what kind of question fails.** One passage: improve the search. A chain: a graph or [several searches](#/l/9-rag/agentic-search). A count or a theme over everything: you need something computed in advance.
- **Facts carry their source.** Without it you can neither cite nor delete.
- **A graph holds only what was extracted.** "Which visit came after frost?" is answered by note v2, and by no fact of ours. Keep the chunks and the ordinary search beside the graph.
- **If the data already has columns, use them.** Tickets, orders and parts lists are in a database. Asking a model to extract from text what a join can give you is a step backwards.

<wild-card id="linkedin-ticket-graph" ask></wild-card>

LinkedIn's case fits this list: tickets already have fields and links to other tickets. Much of that graph did not have to be guessed.

<right-now checked="2026-12-26">

**Microsoft's GraphRAG**, the best-known implementation. <claim-tag kind="documented"></claim-tag>

- Latest release: v3.3.0, of 8 October 2026.
- The README now opens with a warning: "This project is largely in maintenance mode, and won't be accepting new PRs or implementing new features." The reason given is that "the capabilities of frontier models have changed dramatically".
- It also says that "the provided code serves as a demonstration and is not an officially supported Microsoft offering", and that indexing "can be an expensive operation".
- Four ways to ask: *global* (from summaries of groups), *local* (around a name), *DRIFT* (local plus those summaries) and *basic* (ordinary vector search).

**An independent comparison**, "RAG vs. GraphRAG", in its version of November 2026: "RAG performs better on single-hop and detail-oriented factual queries, whereas GraphRAG is more effective on multi-hop, reasoning-intensive questions."

Sources: [repository](https://github.com/microsoft/graphrag) · [documentation](https://microsoft.github.io/graphrag/) · [Han et al.](https://arxiv.org/abs/2502.11371)

</right-now>

**What to do on Monday.** Take 30 real questions that your assistant got wrong. Mark each one: passage, chain, or everything. If fewer than a handful are chains or counts, you do not need a graph.

## Go deeper

### What a model is asked to write

Extraction is a prompt per chunk. A small version of ours, which we did not run:

```text
List the facts in the note. Use only these relations: visit about, made by, warranty, has a.
One fact per line: subject | relation | object
Copy names exactly as the note writes them. If the note states no such fact, write NONE.

Note: Mill Lane, 9 March. Two doors stuck after a night of frost. Put in a new L-9 latch on both.
```

Three decisions hide in it.

- **A closed list of relations** keeps the graph usable. Without it you may get "produced by", "manufactured by" and "from", and your typed queries break.
- **"Copy names exactly"** keeps the source checkable. Merging the spellings is a separate step, with its own table that a person can read and correct.
- **NONE** gives the model a way out, as in [saying "I don't know"](#/l/9-rag/saying-i-dont-know).

The size of the chunk matters too. In a sample test in the GraphRAG paper, GPT-4 "extracted almost twice as many entity references when the chunk size was 600 tokens than when it was 2400". The authors also show the model its own list and ask what it missed.

Use code that parses the lines, checks the relation against the list, and checks that both names stand in the note. That last check is cheap, and it catches invented names.

### Follow relations, not steps

"Three steps from here" is a blunt question. "The part of the visit, then its maker, then the warranty" is a sharp one. Follow facts only from subject to object.

<py-cell id="d1-follow" title="Exercise · a path with a type" uses="visit_graph">
<script type="text/x-python" data-part="starter">
def follow(facts, start, relations):
    """Start at one name and take one relation after the other, always from subject to object."""
    names, used = {start}, []
    for relation in relations:
        step = [fact for fact in facts if ____]
        used += step
        names = ____
    return names, used

clean = [(ALIASES.get(s, s), r, ALIASES.get(o, o), note) for s, r, o, note in FACTS]
for place in ("Mill Lane", "Harbour Street"):
    answer, used = follow(clean, place, ["visit about", "made by", "warranty"])
    print(place, "->", sorted(answer), "from", sorted({fact[3] for fact in used}))
</script>
<script type="text/x-python" data-part="solution">
def follow(facts, start, relations):
    """Start at one name and take one relation after the other, always from subject to object."""
    names, used = {start}, []
    for relation in relations:
        step = [fact for fact in facts if fact[0] in names and fact[1] == relation]
        used += step
        names = {fact[2] for fact in step}
    return names, used

clean = [(ALIASES.get(s, s), r, ALIASES.get(o, o), note) for s, r, o, note in FACTS]
for place in ("Mill Lane", "Harbour Street"):
    answer, used = follow(clean, place, ["visit about", "made by", "warranty"])
    print(place, "->", sorted(answer), "from", sorted({fact[3] for fact in used}))
</script>
<script type="text/x-python" data-part="check">
_clean = [(ALIASES.get(s, s), r, ALIASES.get(o, o), note) for s, r, o, note in FACTS]
_n, _u = follow(_clean, "Mill Lane", ["visit about", "made by", "warranty"])
assert _n == {"1 year"}, f"From Mill Lane the answer is exactly '1 year'. Yours: {_n}. After each relation, names becomes the set of objects, and the old names are dropped."
assert {f[3] for f in _u} == {"v2", "parts-doors", "contracts"}, f"Exactly three notes should be used. Yours: {sorted({f[3] for f in _u})}. A fact counts when its subject is in names AND its relation is the wanted one."
assert follow(_clean, "Harbour Street", ["visit about", "made by", "warranty"])[0] == {"1 year", "3 years"}, "Harbour Street had visits about two parts, so there are two warranties."
assert follow(_clean, "Mill Lane", ["warranty"])[0] == set(), "A place has no warranty of its own. The result should be empty."
</script>
<div data-hint>A fact is <code>(subject, relation, object, note)</code>. Which two of its fields must fit?</div>
<div data-hint><code>fact[0] in names and fact[1] == relation</code>, then <code>names = {fact[2] for fact in step}</code></div>
</py-cell>

3 notes instead of 7. Harbour Street gives two answers, which is right: its visits were about two parts, and the reader should hear both.

The price is that somebody must choose the relations for each question. One way is a set of fixed templates. Another is to let a model write the query. LinkedIn's paper does that: the question is "translated into a graph database language, such as Cypher". And it plans for the day the query fails: "a fallback mechanism reverts to a baseline text-based retrieval method". Treat such a query like any [model-written SQL](#/l/8-building/tool-calling): read-only, with a limit on time and rows.

### Questions about everything: communities

A count needs a clean relation. "What are the main themes in these reports?" does not have one. The GraphRAG paper answers such questions in three moves:

1. **Divide the graph into [[communities|graph-community]]**: groups of names with many links inside and few to the outside. Large groups are divided again, which gives levels.
2. **Summarise each community** with a model, in advance.
3. **At question time**, let the model answer from each summary separately and score how helpful that answer is. Then combine the best partial answers into one.

How do you find groups? You need a score for a division. The usual one, **modularity**, compares the links inside a group with what chance would give:

For each group: `(links inside ÷ all links) − (link ends in the group ÷ all link ends)²`. Add the groups up.

One big group scores exactly 0: 1 − 1². A tiny example: with 2 links, a–b and c–d, the groups {a, b} and {c, d} each score 1/2 − (2/4)² = 0.25, so 0.5 in all.

<py-cell id="d2-groups" title="Exercise · score a division, then find one" uses="visit_graph">
<script type="text/x-python" data-part="starter">
def modularity(groups, links):
    total = 0
    for group in groups:
        inside = sum(1 for a, b in links if ____)
        ends = sum((a in group) + (b in group) for a, b in links)
        total += inside / len(links) - ____
    return total

def merge_groups(links):
    """Start with every name alone. Always join the two groups that raise the score most. Stop when none does."""
    groups = [frozenset([name]) for name in sorted({name for link in links for name in link})]
    best = modularity(groups, links)
    while len(groups) > 1:
        options = []
        for i in range(len(groups)):
            for j in range(i + 1, len(groups)):
                rest = [g for k, g in enumerate(groups) if k not in (i, j)]
                options.append(rest + [groups[i] | groups[j]])
        top = max(options, key=lambda option: round(modularity(option, links), 9))
        if modularity(top, links) <= best + 1e-9:
            break
        groups, best = top, modularity(top, links)
    return groups, best

# The link to the locker type is left out: it joins places that have nothing else in common.
links = [(ALIASES.get(s, s), ALIASES.get(o, o)) for s, relation, o, _ in FACTS if relation != "has a"]
groups, score = merge_groups(links)
for group in groups:
    print(sorted(group))
print("score", round(score, 3))
</script>
<script type="text/x-python" data-part="solution">
def modularity(groups, links):
    total = 0
    for group in groups:
        inside = sum(1 for a, b in links if a in group and b in group)
        ends = sum((a in group) + (b in group) for a, b in links)
        total += inside / len(links) - (ends / (2 * len(links))) ** 2
    return total

def merge_groups(links):
    """Start with every name alone. Always join the two groups that raise the score most. Stop when none does."""
    groups = [frozenset([name]) for name in sorted({name for link in links for name in link})]
    best = modularity(groups, links)
    while len(groups) > 1:
        options = []
        for i in range(len(groups)):
            for j in range(i + 1, len(groups)):
                rest = [g for k, g in enumerate(groups) if k not in (i, j)]
                options.append(rest + [groups[i] | groups[j]])
        top = max(options, key=lambda option: round(modularity(option, links), 9))
        if modularity(top, links) <= best + 1e-9:
            break
        groups, best = top, modularity(top, links)
    return groups, best

# The link to the locker type is left out: it joins places that have nothing else in common.
links = [(ALIASES.get(s, s), ALIASES.get(o, o)) for s, relation, o, _ in FACTS if relation != "has a"]
groups, score = merge_groups(links)
for group in groups:
    print(sorted(group))
print("score", round(score, 3))
</script>
<script type="text/x-python" data-part="check">
_two = [("a", "b"), ("c", "d")]
assert abs(modularity([{"a", "b", "c", "d"}], _two)) < 1e-9, f"One group with everything scores 0: 1 - 1 squared. Yours: {modularity([{'a', 'b', 'c', 'd'}], _two)}. The number of link ENDS is twice the number of links."
assert abs(modularity([{"a", "b"}, {"c", "d"}], _two) - 0.5) < 1e-9, f"The example in the text scores 0.5. Yours: {modularity([{'a', 'b'}, {'c', 'd'}], _two)}."
assert modularity([{"a", "c"}, {"b", "d"}], _two) < 0, "A link is inside only when BOTH of its names are in the group."
_g, _s = merge_groups(links)
assert len(_g) == 3 and abs(_s - 0.504) < 0.001, f"Expected three groups with a score of 0.504. Yours: {len(_g)} groups, {_s:.3f}."
</script>
<div data-hint>A link lies inside when both ends do. All link ends together are <code>2 * len(links)</code>.</div>
<div data-hint><code>a in group and b in group</code>, and <code>(ends / (2 * len(links))) ** 2</code></div>
</py-cell>

Three groups: the L-9 latches of Corvin Metals, the electrical parts of Halden Electric, and the one visit about a latch from Dorn. Those are the themes of the notes, and nobody named them in advance. Harbour Street sits in the Corvin group although it also had a visit about a board. Each name gets one group, so a border always cuts something.

Trying every pair is far too slow for a real graph. The paper uses the **Leiden** algorithm, which moves single names between groups. Its authors prove that its communities are "guaranteed to be connected", which the older Louvain method does not ensure.

What did it bring? On two collections of 1 to 1.7 million tokens, a model compared pairs of answers. For comprehensiveness, the graph's answers won 72 to 83 percent of the comparisons with vector search. Vector search gave the most direct answers in every comparison. Summaries of the largest groups alone needed "over 97% fewer tokens" than summarising all the source text for each question. Remember who was the judge: a model, on questions about the whole collection, made for this kind of task, in a paper by the method's own authors.

### What the reading costs

The cost comes before the first question. The smaller collection of the paper had 1,669 chunks of 600 tokens, and took 281 minutes to index with the model of that time. Here is an estimate for the first pass alone. The 2,000 tokens of instructions and 600 tokens of output per chunk are our assumptions.

<catch-up id="token-pricing">

In this lesson: 1,669 requests with 2,600 tokens in and 600 out, at $2 in and $10 out per million tokens.

</catch-up>

<py-cell id="d3-cost" title="Look · one pass over 1,669 chunks" uses="visit_graph">
<script type="text/x-python" data-part="starter">
chunks, size = 1669, 600
instructions, written = 2000, 600                         # tokens per chunk. ASSUMPTIONS: measure your own
price_in, price_out, price_embed = 2.00, 10.00, 0.02      # dollars per million tokens, read 2026-12-26

graph_cost = chunks * ((instructions + size) * price_in + written * price_out) / 1e6
embed_cost = chunks * size * price_embed / 1e6
print(f"extract facts: ${graph_cost:.2f}")
print(f"embed chunks : ${embed_cost:.3f}")
print(f"ratio        : {graph_cost / embed_cost:.0f} times")

print("\nif 9 of 10 facts are extracted (an assumption), a chain survives with chance")
for hops in (1, 2, 3, 4):
    print(f"  {hops} facts: {0.9 ** hops:.2f}")
</script>
</py-cell>

About 19 dollars against 2 cents. (Prices of Claude Sonnet 5.6 and OpenAI's text-embedding-3-small.) Nineteen dollars is not much, but it scales with the text and comes back when the prompt or the model changes. The summaries of the communities come on top. For Microsoft's own later variant, LazyGraphRAG, the company reports indexing costs "identical to vector RAG and 0.1% of the costs of full GraphRAG". It moves the work with the model to the moment of the question.

The second half of the output matters more. If each fact is found with a chance of 0.9, independently, a chain of three survives in 73 of 100 cases. In the comparison by Han et al., "only about 65.8% of answer entities appear in the constructed KG for HotPotQA", a set of multi-hop questions, for one of the two kinds of graph they built. (KG is short for knowledge graph.) What is not in the graph cannot be found by walking it.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="Chance that a chain of facts is complete when each fact is extracted with chance 0.9: one fact 0.90, two 0.81, three 0.73, four 0.66.">
  <text x="12" y="30" font-size="18">9 of 10 facts found. is the whole chain there?</text>
  <text x="24" y="78" font-size="19">1: 0.90</text>
  <text x="130" y="78" font-size="19">2: 0.81</text>
  <text x="236" y="78" font-size="19">3: 0.73</text>
  <text x="342" y="78" font-size="19">4: 0.66</text>
  <path class="ink hl" d="M234 88 Q268 94 304 87"/>
  <text x="12" y="126" font-size="16" class="soft">so keep ordinary search as a second way in</text>
</svg>
</figure>

### Changes, deletions, rights

- **An edited chunk**: drop every fact whose source is that chunk, then extract again. A fact with several sources stays while one of them remains. This is [index sync](#/l/9-rag/keeping-an-index-in-sync) with one more table.
- **A deleted person**: their name may also stand in summaries. Record which chunks fed a summary, and write it again.
- **Rights**: a fact inherits the rights of its chunk, so filter during the walk. A summary built from ten documents may be read only by someone who may read all ten. If rights differ per person, summaries over everything are a leak by design. See [access control](#/l/9-rag/access-control).

### Graph, or something simpler?

| The question | Try first | A graph helps when |
|---|---|---|
| One passage answers it | [Hybrid search](#/l/9-rag/hybrid-search) and reranking | Never for this alone |
| A chain of two or three facts | [Agentic search](#/l/9-rag/agentic-search): nothing to build in advance | The same chains are asked every day, or searches miss the middle link |
| A count over all documents | Extract that one field into a table and use SQL | You need many relations, and their combinations |
| Themes of a collection | Summarise each document once, then the summaries | The collection is large and themes cross documents |
| How do these two things relate? | | This is what a graph is for |

You also do not need a graph database to begin. Our whole graph is a table with four columns. Two or three fixed steps are two or three joins. A special database earns its place when paths have no fixed length and the graph is large.

### Common bugs

| What you see | Look at |
|---|---|
| Chains stop one step early | Names: list all pairs that differ only in "Ltd", case or a space |
| Two people became one | Merging was too eager. "J. Weber" is not always the same person. Keep merges in a table so that they can be undone |
| Answers mix unrelated things | The walk went through a name with hundreds of links. Close it |
| True facts, wrong answer | The path has the wrong relations or direction, as in Experiment 1. Show the path in the log |
| The graph contradicts the newest document | Facts of an old version were not removed |
| Good demo, poor results on real questions | You tested with questions written while looking at the graph |

### Interview questions

**When would you use GraphRAG?** When failed questions are mostly chains or themes over many documents, and the text has names that repeat. I would show that with labelled failures first, and compare with agentic search, which needs no index of its own.

**What is the difference between local and global questions?** A local one is about a name: find it, collect its neighbourhood. A global one is about the collection: no start exists, so it is answered from summaries or counts made in advance.

**Your graph answers wrongly although every fact is right. How?** The path connects facts that do not belong together, often through a name with many links or because a split name hid the right path. I would log the path and restrict the relations.

**How would you evaluate it?** In parts: which share of labelled facts was extracted, which share of names was merged correctly, whether the needed notes were retrieved, and then the answer. All against the same baseline with the same budget of tokens.

**What does it cost?** One model call per chunk at least, before the first question, and again for each changed chunk. With our assumptions that was about 900 times the price of embedding the same text.

### Harder exercises

1. Add `closed` to `walk`: names that may be reached but not passed. From Mill Lane with 4 steps, how many notes are left if BX-210 is closed?
2. Write `forget(facts, note)` for a deleted note. Which question of this lesson has no answer once `parts-doors` is gone?
3. Find likely duplicates: list all pairs of names that become equal without "Ltd", "GmbH", case and spaces. What must a person still decide?
4. Remove each of the 20 facts in turn and ask both questions again. How many facts can disappear without changing an answer?

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Which two kinds of question does top-k search handle badly, and what does a graph do for each?

<div slot="answer">

Chains, where one fact is needed to find the next: start at the name and walk. Questions about the whole collection: no start, so count over the facts, or answer from summaries of communities made in advance.

</div>
</recall-q>
<recall-q id="r2">

"Corvin Metals" and "Corvin Metals Ltd" stay two names. What went wrong in our walk, and why was it worse than finding nothing?

<div slot="answer">

The right path broke. With 5 steps the walk reached the warranty of another company by a detour of true facts: 3 years instead of 1. It looks like an answer with evidence.

</div>
</recall-q>
<recall-q id="r3">

Why not simply allow more steps?

<div slot="answer">

Names with many links connect almost everything. From Mill Lane, 3 steps collected 7 of 12 notes and 4 steps 10. Follow chosen relations, close such names, or keep a budget.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="graphrag-paper,linkedin-kg-rag-paper,rag-vs-graphrag,microsoft-graphrag-repo"></res-list>
