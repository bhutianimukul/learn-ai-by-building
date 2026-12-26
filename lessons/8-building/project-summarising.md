---
id: 8-building/project-summarising
title: Project: summarising
build: A program that summarises a six-part report in four ways (stuff, map-reduce, refine and a plain join), and a check that lists the facts each summary lost and the numbers it made up.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["stop-reason", "eval-basics", "max-output-tokens"]
widget: project-summarising
sources:
  - Chang et al., BooookScore, A systematic exploration of book-length summarization in the era of LLMs | https://arxiv.org/abs/2310.00785 | 2024-04-13
  - Kim et al., FABLES, Evaluating faithfulness and content selection in book-length summarization | https://arxiv.org/abs/2404.01261 | 2024-09-30
  - Anthropic, Legal summarization | https://platform.claude.com/docs/en/about-claude/use-case-guides/legal-summarization | opened 2026-12-26
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
---

A manager gets a long report and reads only your summary. If the summary drops the deadline, nobody notices. A missing fact leaves no trace.

So this project has two halves. You build the usual ways to summarise a long document. Then you build the check that shows what each of them lost and what it made up.

### What runs on this page

- **Four reports of our own**, about 1,070 words each, in six parts. We invented them. For each one we wrote down 12 facts that a summary must keep, two per part, before any model saw it. "Outage" is for practice. The other three are held out: we fixed prompts and checks before we looked at them.
- **Recorded replies of a real model**: SmolLM2 with 1.7 billion parameters, run on a server on 26 December 2026. It is small and old. Its numbers say nothing about a larger model. The method and the checks are the same for both.

## Predict

A report has six parts with two important facts in each. A program reads part 1 and writes a summary. Then it gives the model that summary and part 2, and asks for a new summary that covers both. It goes on like this to part 6. Every summary may have the same length.

<predict-q id="p-refine" kind="choice">

With our small model, which parts are in the last summary?

- All six, a little of each
- Mostly the last ones, because they were read last
- <span data-correct>Only the first two</span>

<div slot="reveal">

**Only the first two**, in all three held-out reports. The model copied the old summary, began to add part 2, and reached the length limit. From then on it gave back the same text, word for word. Parts 3 to 6 were sent and paid for, and left nothing.

</div>
</predict-q>

## Play

Each method had the same report and the same instructions: at most 150 words, and keep the decisions, dates, amounts and names.

<summary-desk id="desk"></summary-desk>

Three things to try:

1. Take **Bakery** and go through the four methods. Look at which parts have a ✓, not only at the total.
2. Choose **Refine** and play the steps below. Watch what happens at request 3.
3. Choose **Join** and look at the number of words. Something was paid for those ✓.

<flow-player flow="where-facts-go" input-from="#desk" title="Which facts are in the text, request by request"></flow-player>

## The idea

There are three classic ways to summarise a document in pieces:

- **[[Stuff|stuff-summarising]]**: put everything into one request. It works while the document fits the [[context window|context-window]].
- **[[Map-reduce|map-reduce-summarising]]**: summarise each part alone (map), then ask for one summary of the summaries (reduce).
- **[[Refine|refine-summarising]]**: go through the parts in order and keep rewriting one summary.

<figure class="hand-note">
<svg viewBox="0 0 440 190" role="img" aria-label="Stuff: all parts go to one summary. Map-reduce: each part gets a small summary, and these become one. Refine: a chain, where each part changes the summary from before.">
  <text x="12" y="30" font-size="19">stuff</text>
  <path class="ink" d="M130 14 h22 v22 h-22 Z M158 14 h22 v22 h-22 Z M186 14 h22 v22 h-22 Z M216 25 L252 25 M244 18 L254 25 L244 32"/>
  <text x="264" y="31" font-size="17">one summary</text>
  <text x="12" y="92" font-size="19">map-reduce</text>
  <path class="ink" d="M130 74 h22 v22 h-22 Z M158 74 h22 v22 h-22 Z M186 74 h22 v22 h-22 Z M141 98 L141 114 M169 98 L169 114 M197 98 L197 114 M134 118 h14 M162 118 h14 M190 118 h14"/>
  <path class="ink hl" d="M212 116 L252 100 M242 98 L254 99 L247 109"/>
  <text x="264" y="104" font-size="17">joined again: loses here</text>
  <text x="12" y="166" font-size="19">refine</text>
  <path class="ink" d="M130 150 h22 v22 h-22 Z M152 161 L174 161 M174 150 h22 v22 h-22 Z M196 161 L218 161 M218 150 h22 v22 h-22 Z"/>
  <path class="ink hl" d="M240 161 L254 161 M247 155 L256 161 L247 167"/>
  <text x="264" y="167" font-size="17">each waits for the last</text>
</svg>
</figure>

They look like three ways to read. The more useful view is: three ways to **share out the space for writing**. A summary has a length limit, so facts compete for room.

With stuff, whoever writes first gets the room. In refine, the old summary already fills it. In map-reduce every part has its own room, until the last request puts them all into one.

<catch-up id="max-output-tokens">

In this project: the prompt asked for 150 words, and our limit was 300 tokens. The model ignored the 150 words, so the limit decided where the text ends.

</catch-up>

### Two kinds of mistake, two kinds of check

**Missing facts.** You cannot see them in the summary. You need a list of what must be there, made from the source, before you read any summary.

**Invented facts**, also called [[hallucination]]. Here you go the other way: take each statement of the summary and look for it in the source.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 170" role="img" aria-label="From the source to the summary finds missing facts. From the summary to the source finds invented facts.">
  <path class="ink" d="M14 40 h90 v70 h-90 Z M196 52 h84 v46 h-84 Z"/>
  <text x="30" y="80" font-size="18">source</text><text x="204" y="80" font-size="17">summary</text>
  <path class="ink hl" d="M108 56 Q150 34 190 56 M180 48 L192 57 L178 62"/>
  <text x="112" y="30" font-size="17">missing?</text>
  <path class="ink no" d="M190 96 Q150 122 110 98 M120 106 L108 97 L122 92"/>
  <text x="108" y="140" font-size="17">invented?</text>
  <text x="14" y="162" font-size="15" class="soft">one direction never finds both</text>
</svg>
</figure>

A summary with one true sentence passes the second check perfectly, and fails the first. So always run both.

## Code along

Four steps. Fill each gap marked `____` and press **Run**. `ask_model(messages)` returns the recorded reply. If your prompt differs from the recorded one, it tells you where.

### Step 1: stuff and map-reduce

`stuff_prompt(parts, style)`, `map_prompt(part, i, n, style)` and `reduce_prompt(summaries, style)` are given. `style` is `"keep"`: it asks for decisions, dates, amounts and names.

<py-cell id="s1-map" title="Step 1 · seven requests" uses="long_reports,summary_runs">
<script type="text/x-python" data-part="starter">
def stuff(report, style):
    return ask_model(stuff_prompt(report["parts"], style))

def map_reduce(report, style):
    parts = report["parts"]
    summaries = [____ for i, part in enumerate(parts, 1)]    # one request for each part
    return ____                                              # one more, for all the summaries

report = REPORT["outage"]
for method in (stuff, map_reduce):
    CALLS.clear()
    text = method(report, "keep")
    print(f"--- {method.__name__}: {len(CALLS)} requests, {len(text.split())} words\n{text}\n")
</script>
<script type="text/x-python" data-part="solution">
def stuff(report, style):
    return ask_model(stuff_prompt(report["parts"], style))

def map_reduce(report, style):
    parts = report["parts"]
    summaries = [ask_model(map_prompt(part, i, len(parts), style)) for i, part in enumerate(parts, 1)]
    return ask_model(reduce_prompt(summaries, style))

report = REPORT["outage"]
for method in (stuff, map_reduce):
    CALLS.clear()
    text = method(report, "keep")
    print(f"--- {method.__name__}: {len(CALLS)} requests, {len(text.split())} words\n{text}\n")
</script>
<script type="text/x-python" data-part="check">
CALLS.clear()
_t = map_reduce(REPORT["outage"], "keep")
assert len(CALLS) == 7, f"Map-reduce on six parts needs 7 requests: one per part, and one that joins. Yours sent {len(CALLS)}."
assert _t == RUN["outage/keep/reduce"][3], "Return the reply of the last request, the one with reduce_prompt."
assert map_reduce(REPORT["move"], "plain") == RUN["move/plain/reduce"][3], "With another report and style='plain' the result is wrong. Use the arguments report and style, not fixed values."
</script>
<div data-hint>The map step: <code>ask_model(map_prompt(part, i, len(parts), style))</code>.</div>
<div data-hint>The reduce step sends the list of summaries: <code>ask_model(reduce_prompt(summaries, style))</code>.</div>
</py-cell>

Read the ends of both texts. They stop in the middle.

<catch-up id="stop-reason">

In this project: all 12 final summaries with `keep` on the four reports (stuff, map-reduce and refine) ended because of the limit, not because the model was done.

</catch-up>

### Step 2: refine

`refine_prompt(so_far, part, style)` takes the summary so far. For the first part, `so_far` is `None`.

<py-cell id="s2-refine" title="Step 2 · one summary, rewritten six times" uses="long_reports,summary_runs">
<script type="text/x-python" data-part="starter">
def refine(report, style):
    so_far = None
    for part in report["parts"]:
        ____                                                 # the new summary takes the place of the old one
    return so_far

CALLS.clear()
print(refine(REPORT["outage"], "keep"))
print("\nrequests, in this order:", CALLS)
</script>
<script type="text/x-python" data-part="solution">
def refine(report, style):
    so_far = None
    for part in report["parts"]:
        so_far = ask_model(refine_prompt(so_far, part, style))
    return so_far

CALLS.clear()
print(refine(REPORT["outage"], "keep"))
print("\nrequests, in this order:", CALLS)
</script>
<script type="text/x-python" data-part="check">
CALLS.clear()
_t = refine(REPORT["library"], "keep")
assert _t is not None, "refine returned None. Keep each reply: so_far = ask_model(...)."
assert CALLS == [f"library/keep/refine{i}" for i in range(1, 7)], f"Refine sends six requests, one per part, each with the summary from the one before. Yours sent {CALLS}."
assert _t == RUN["library/keep/refine6"][3], "Return the summary after the last part."
</script>
<div data-hint>The prompt needs three things: <code>refine_prompt(so_far, part, style)</code>.</div>
<div data-hint>Store the reply under the same name: <code>so_far = ask_model(...)</code>.</div>
</py-cell>

Map requests can run side by side. Refine requests cannot: each waits for the one before. That is a chain of six against a chain of two.

### Step 3: the check

<catch-up id="eval-basics">

In this project: one case is one fact in one summary. The check is code, so it gives the same answer every time.

</catch-up>

Each fact is `(part number, sentence, patterns)`. The sentence is for you. The patterns are for `re.search`, and **all** of them must be found. `patterns_all(fact, text)` does that. `numbers(text)` gives the numbers written in a text. `known_numbers(report)` gives those of the report, and knows that "nineteen" is 19.

<py-cell id="s3-check" title="Step 3 · what is missing, what is new" uses="long_reports,summary_runs">
<script type="text/x-python" data-part="starter">
def kept(summary, report):
    """The positions of the facts that are in the summary."""
    return [i for i, fact in enumerate(report["facts"]) if ____]

def invented(summary, report):
    """Numbers of the summary that the report does not have."""
    return sorted(____)

report = REPORT["outage"]
summary = refine(report, "keep")
for i, (part, sentence, patterns) in enumerate(report["facts"]):
    print("  kept" if i in kept(summary, report) else "  LOST", f"part {part}: {sentence}")
print("numbers that are not in the report:", invented(summary, report))
</script>
<script type="text/x-python" data-part="solution">
def kept(summary, report):
    return [i for i, fact in enumerate(report["facts"]) if patterns_all(fact, summary)]

def invented(summary, report):
    return sorted(numbers(summary) - known_numbers(report))

report = REPORT["outage"]
summary = refine(report, "keep")
for i, (part, sentence, patterns) in enumerate(report["facts"]):
    print("  kept" if i in kept(summary, report) else "  LOST", f"part {part}: {sentence}")
print("numbers that are not in the report:", invented(summary, report))
</script>
<script type="text/x-python" data-part="check">
_r = REPORT["outage"]
assert kept(_r["by_hand"], _r) == list(range(12)), f"The summary that we wrote by hand keeps all 12 facts. Yours finds {kept(_r['by_hand'], _r)}. Search in the summary: patterns_all(fact, summary)."
assert kept("The load test was slow.", _r) == [], "'The load test was slow' does not say who switches it on again, or when. A fact is kept only when ALL its patterns are found, which patterns_all checks."
_i = invented("In 2020 it took 19 minutes, and 318 customers waited.", _r)
assert _i != ["19", "2020"], "19 is reported as invented, but the report says 'nineteen'. Take known_numbers(report), which also reads number words."
assert _i == ["2020"], f"The sentence has 2020, 19 and 318, and only 2020 is not in the report. Yours: {_i}. Take the numbers of the summary minus the known numbers of the report."
</script>
<div data-hint>The first gap calls the given function: <code>patterns_all(fact, summary)</code>.</div>
<div data-hint>Both functions return sets, so you can subtract: <code>numbers(summary) - known_numbers(report)</code>.</div>
</py-cell>

Three facts of twelve, and a year, 2020, that the report never mentions. It reads well, and that is the danger.

### Step 4: a fourth way, and the score

On the practice report, the six part summaries together held all 12 facts. The request that joined them kept 5. So why ask a model to join? Code can put them one after another. The join is exactly the text that map-reduce sends to its last request, so its score also counts the facts before that request.

<py-cell id="s4-score" title="Step 4 · four methods on the held-out reports" uses="long_reports,summary_runs">
<script type="text/x-python" data-part="starter">
def join(report, style):
    return ____                                              # map_summaries(report, style), with an empty line between

def score(method, reports, style="keep"):
    """Facts kept, numbers invented and words, added up over the reports."""
    facts = made_up = words = 0
    for report in reports:
        summary = method(report, style)
        facts += ____
        made_up += ____
        words += len(summary.split())
    return facts, made_up, words

rows = {"stuff": stuff, "map-reduce": map_reduce, "refine": refine, "join": join,
        "by hand": lambda report, style: report["by_hand"]}
print("three held-out reports   facts of 36   made-up numbers   words")
for name, method in rows.items():
    facts, made_up, words = score(method, HELD_REPORTS)
    print(f"{name:25}{facts:8}{made_up:16}{words:13}")
</script>
<script type="text/x-python" data-part="solution">
def join(report, style):
    return "\n\n".join(map_summaries(report, style))

def score(method, reports, style="keep"):
    facts = made_up = words = 0
    for report in reports:
        summary = method(report, style)
        facts += len(kept(summary, report))
        made_up += len(invented(summary, report))
        words += len(summary.split())
    return facts, made_up, words

rows = {"stuff": stuff, "map-reduce": map_reduce, "refine": refine, "join": join,
        "by hand": lambda report, style: report["by_hand"]}
print("three held-out reports   facts of 36   made-up numbers   words")
for name, method in rows.items():
    facts, made_up, words = score(method, HELD_REPORTS)
    print(f"{name:25}{facts:8}{made_up:16}{words:13}")
</script>
<script type="text/x-python" data-part="check">
_j = join(REPORT["move"], "keep")
assert isinstance(_j, str), f"join should return one text, and yours returns a {type(_j).__name__}. Use \"\\n\\n\".join(...)."
assert _j == "\n\n".join(RUN[f"move/keep/map{i}"][3] for i in range(1, 7)), "The text should be the six part summaries in order, with an empty line (two line breaks) between them."
_s = score(lambda report, style: "In 1066 the lease ended on 30 September and Northgate was chosen.", [REPORT["move"]])
assert _s == (2, 1, 12), f"This sentence keeps 2 facts of the move report, has 1 made-up number (1066) and 12 words. Yours: {_s}. Count the lists: len(kept(...)) and len(invented(...))."
assert [score(m, HELD_REPORTS)[0] for m in (stuff, map_reduce, refine, join)] == [13, 15, 9, 31], "On the held-out reports expect 13, 15, 9 and 31 facts."
</script>
<div data-hint><code>"\n\n".join(list_of_texts)</code> makes one text. The error "expected string or bytes-like object, got 'list'" means that <code>join</code> still returns the list.</div>
<div data-hint><code>kept</code> returns a list, and you need how many: <code>len(kept(summary, report))</code>. The same for <code>invented</code>. Without <code>len</code> Python complains about 'int' and 'list'.</div>
</py-cell>

| Facts kept, of 12 | Move | Bakery | Library | Sum, of 36 |
|---|---|---|---|---|
| stuff | 6 | 4 | 3 | 13 |
| map-reduce | 5 | 5 | 5 | 15 |
| refine | 3 | 4 | 2 | 9 |
| join | 12 | 11 | 8 | 31 |

Between 9, 13 and 15 there is little to say: three reports and one model. The gap to 31 is large, and it is there in each report. But look at the words. The join has about 510 words per report, half of the report itself. Stuff has 239, map-reduce 227, and we needed 144 by hand for all 12 facts.

So the join keeps twice as many facts as map-reduce in more than twice the words. It is not a better writer. It gives every part a guaranteed place.

## Break it

<break-it id="b1">

**Experiment 1: refine, part by part.** We take the bakery report and count the facts after each request.

<predict-q id="b1-p" kind="number" answer="0">

Parts 3 to 6 hold 8 facts. How many of these 8 are in the summary after request 6?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the summary after each part" uses="long_reports,summary_runs">
<script type="text/x-python" data-part="starter">
for name in ("bakery", "move", "library"):
    report, before = REPORT[name], None
    print(name)
    for number, text in enumerate(refine_steps(report, "keep"), 1):
        same = "   the same text as before" if text == before else ""
        print(f"  after part {number}: {len(kept(text, report)):2} facts, {len(text.split())} words{same}")
        before = text
print("\nthe bakery summary after part 6, from the middle:\n", RUN["bakery/keep/refine6"][3][420:760])
</script>
</py-cell>

<div slot="why">

**None.** Request 2 wrote until the limit stopped it. In request 3, the old summary already fills all the space. The model copies it, reaches the limit at the same place, and part 3 never gets a word. Requests 3, 4, 5 and 6 return the same text.

Look at the printed piece: the "summary" contains the words "Next part:" and then the report itself. The model was not summarising. It was copying its prompt.

Nothing failed here in the technical sense. Six requests, six answers. Two cheap alarms find it: **the text did not change after a new part**, and **the stop reason is the limit**.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: fool the check.** One of the bakery facts is "Sales in the five shops rose by 12 percent". Its pattern is `12%` or `12 percent`. The check says that the map-reduce summary with the style `plain` keeps this fact.

<predict-q id="b2-p" kind="choice">

What does that summary say about sales?

- That they rose by 12%
- <span data-correct>That they rose by 19%</span>
- Nothing

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the right number, the wrong thing" uses="long_reports,summary_runs">
<script type="text/x-python" data-part="starter">
report = REPORT["bakery"]
summary = map_reduce(report, "plain")
fact = report["facts"][8]
print("fact:        ", fact[1])
print("check says:  ", "kept" if 8 in kept(summary, report) else "lost")
print("made up:     ", invented(summary, report))
for sentence in re.split(r"(?<=[.])\s+", summary):
    if "12%" in sentence or "19%" in sentence:
        print("it says:     ", sentence)
</script>
</py-cell>

<div slot="why">

**19%**, the number that the report itself corrects in part 5. The 12% stands in another sentence, about bread thrown away. That fell by a quarter.

So two sentences are wrong, and both checks are happy: 12 is there, and 12 and 19 are numbers of the report. A pattern sees that a number is present. It does not see what the number is about.

The author of this lesson, an AI model, read all nine summaries of stuff, map-reduce and refine in the table. Of the 37 facts that the check counted as kept, 4 were not really said. A second AI reader looked at 22 of the 37, agreed about these 4 and doubted one more. No person has checked either reading. It missed none in the other direction. So the real sum is 33, and the ranking is no finding anyway. Publish such a count next to your score.

</div>
</break-it>

## In real models

What we expect to last:

- **Read the stop reason first.** A summary that was cut has lost its end, whatever the method.
- **Count per part, not only in total.** The pattern of the losses tells you the cause.
- **Every joining step loses again.** Use one only if you need the shorter text.
- **Method and model belong together.** Which one wins has to be measured with your model.

The last point has evidence. BooookScore, a study from 2023 and 2024, compared map-reduce ("hierarchical merging") and refine ("incremental updating") on 100 books. With GPT-4, refine worked. The authors report that it gives less coherent text, but a "higher level of detail than hierarchical merging". With LLaMA-2-7B, a small model, it did not work "at all, as it just copied text from the chunks until it reached the summary length limit". That is what you saw above.

FABLES (2024) had people check summaries of 26 books that they had read. They complained about missing information in 52% of the summaries of the best model there, and in more than 80% for two others. The authors also had models judge whether claims are true to the book, and found that none "correlates strongly with human annotations". Both studies are old for this field, and novels are not reports. Take the method from them, not the ranks.

<right-now checked="2026-12-26">

**What each method costs.** Tokens per report from our recordings, at the list price of Claude Haiku 5.5: $0.10 per million input tokens and $0.50 per million output tokens. Another model writes other lengths, and counts tokens a little differently.

| Per report | Requests | Waits in a row | Tokens in | Tokens out | 1,000 reports |
|---|---|---|---|---|---|
| stuff | 1 | 1 | 1,400 | 300 | $0.29 |
| join | 6 | 1 | 1,946 | 693 | $0.54 |
| map-reduce | 7 | 2 | 2,780 | 993 | $0.77 |
| refine | 6 | 6 | 3,370 | 1,619 | $1.15 |

Anthropic's guide for legal documents names map-reduce "meta-summarization" and shows code for documents that do not fit the window. Its example cuts the text every 20,000 characters, which can fall inside a sentence. <claim-tag kind="documented"></claim-tag>

Sources: [Anthropic: legal summarization](https://platform.claude.com/docs/en/about-claude/use-case-guides/legal-summarization) · [Anthropic: pricing](https://platform.claude.com/docs/en/about-claude/pricing)

</right-now>

Refine is the most expensive here because it writes the summary again for each part. When nobody waits, a [batch](#/l/12-production/batching-for-cost) halves the price, but a chain of six would need six batches in a row.

## Go deeper

### Exercise: the number that the check did not see

`numbers()` takes digits only. The map-reduce summary of the bakery report says "3.3 million euros in sales". No such number exists. The check cut it into 3 and 3, and 3 is in the report. Keep a decimal number, and a time such as 16:30, in one piece.

<py-cell id="d1-figures" title="Exercise · 3.3 is one number" uses="long_reports,summary_runs">
<script type="text/x-python" data-part="starter">
def figures(text):
    """Numbers as they are written: 3.3 and 16:30 stay whole, 236,000 becomes 236000."""
    text = re.sub(r"(?<=\d),(?=\d{3})", "", text)
    return set(re.findall(____, text))

for name, method in METHODS.items():
    for report in HELD_REPORTS:
        known = known_numbers(report) | figures(" ".join(report["parts"]))
        new = figures(method(report, "keep")) - known
        if new:
            print(f"{name:11}{report['id']:9}{sorted(new)}")
</script>
<script type="text/x-python" data-part="solution">
def figures(text):
    text = re.sub(r"(?<=\d),(?=\d{3})", "", text)
    return set(re.findall(r"\d+(?:[.:]\d+)*", text))

for name, method in METHODS.items():
    for report in HELD_REPORTS:
        known = known_numbers(report) | figures(" ".join(report["parts"]))
        new = figures(method(report, "keep")) - known
        if new:
            print(f"{name:11}{report['id']:9}{sorted(new)}")
</script>
<script type="text/x-python" data-part="check">
_f = figures("It cost 3.3 million until 16:30.")
assert "16:30." not in _f, "The full stop at the end of the sentence is in your number. A dot belongs to it only when a digit follows: (?:[.:]\\d+)*"
assert _f == {"3.3", "16:30"}, f"Expect 3.3 and 16:30, each in one piece. Yours: {sorted(map(str, _f))}. A number is digits, then any number of groups of a dot or colon AND more digits."
assert figures("In 2023, 236,000 euros") == {"2023", "236000"}, f"Whole numbers must still work. Expect 2023 and 236000. Yours: {sorted(map(str, figures('In 2023, 236,000 euros')))}."
</script>
<div data-hint>Start with <code>\d+</code>. Then a group that may come zero or more times.</div>
<div data-hint>The group is a dot or a colon with digits after it: <code>(?:[.:]\d+)*</code>.</div>
</py-cell>

Now 3.3 and 2.5 are found. So are 6.1 and 6.2, which are only the numbers of a list in a library summary: a false alarm. We found the gap in the check by reading, after the scores. So the table in step 4 keeps the old check. Changing a check after you have seen the results, and then reporting the new number as if it were planned, is how people fool themselves.

### Exercise: an alarm without a list of facts

The fact list costs a person's time, so you will have it for some test documents. In production there is none. But code can do a weaker thing for every document: does the summary hold **anything** from part 4?

An **own number** of a part stands in that part and in no other. A part is **silent** when not one of its own numbers is in the summary.

<py-cell id="d2-silent" title="Exercise · which parts are silent?" uses="long_reports,summary_runs">
<script type="text/x-python" data-part="starter">
def own_numbers(report):
    """For each part, the numbers that stand in it and in no other part."""
    found = [figures(part.split("\n", 1)[1]) for part in report["parts"]]
    return [mine - ____ for i, mine in enumerate(found)]

def silent_parts(summary, report):
    return [i for i, own in enumerate(own_numbers(report), 1) if ____]

for name, method in METHODS.items():
    silent = [silent_parts(method(report, "keep"), report) for report in HELD_REPORTS]
    print(f"{name:11}{sum(map(len, silent)):3} of 18 parts silent   {silent}")
</script>
<script type="text/x-python" data-part="solution">
def own_numbers(report):
    found = [figures(part.split("\n", 1)[1]) for part in report["parts"]]
    return [mine - set().union(*found[:i], *found[i + 1:]) for i, mine in enumerate(found)]

def silent_parts(summary, report):
    return [i for i, own in enumerate(own_numbers(report), 1) if not own & figures(summary)]

for name, method in METHODS.items():
    silent = [silent_parts(method(report, "keep"), report) for report in HELD_REPORTS]
    print(f"{name:11}{sum(map(len, silent)):3} of 18 parts silent   {silent}")
</script>
<script type="text/x-python" data-part="check">
_r = {"parts": ["1. A\nIn 2009 we had 5 cats.", "2. B\nThe 5 cats ate 80 fish.", "3. C\nBy 9:30 all 80 were gone."]}
_o = own_numbers(_r)
assert _o == [{"2009"}, set(), {"9:30"}], f"In this small report 5 and 80 stand in two parts, so the own numbers are 2009, nothing, and 9:30. Yours: {_o}. Take away the numbers of ALL other parts, before and after."
assert silent_parts("Since 2009.", _r) == [2, 3], f"The summary 'Since 2009.' speaks of part 1 only, so parts 2 and 3 are silent. Yours: {silent_parts('Since 2009.', _r)}. A part is silent when own & figures(summary) is empty."
assert [sum(len(silent_parts(m(r, "keep"), r)) for r in HELD_REPORTS) for m in METHODS.values()] == [10, 8, 12, 0], "Expect 10, 8, 12 and 0 silent parts."
</script>
<div data-hint>All other parts together: <code>set().union(*found[:i], *found[i + 1:])</code>.</div>
<div data-hint>An empty set counts as false: <code>not own &amp; figures(summary)</code>.</div>
</py-cell>

Refine leaves parts 3 to 6 silent in every report. In the first three methods 30 parts are silent, and 25 of these had really lost both facts. It is an alarm, not a verdict: our own summaries keep all 12 facts, and three of the four have a silent part too. A part without numbers cannot be watched like this.

### A fact that is corrected later

In each report, part 2 gives a number and part 5 corrects it: 19 percent, then 12. The prompt said to give only the corrected number. Refine gave the old one alone in all three held-out reports, map-reduce in two. The join gave both in all three.

For map-reduce there is a deeper reason. The request that reads part 2 cannot know what part 5 says. So part summaries must keep the subject and the source of a number ("first count, 210"), and only the joining step can choose. If your documents have amendments, put such a case into your test.

### What the reading found and the code did not

The same AI author read the summaries against the reports. These statements are invented, and every number in them is allowed:

- "Costs increased by 71% due to the trial": 71% is the share of wages in the extra cost.
- Bakeries "stayed open until 16:30": that is when they baked. They were open until 20:00.
- "The town council is now in charge of managing the new system": nobody says so.

For such claims you need a reader, a person or a model, that takes each statement back to the source. [Faithfulness](#/l/9-rag/faithfulness) builds that check. It costs a request per statement, so run the code checks first.

### Does it help to say what must survive?

| Facts of 36 | stuff | map-reduce | refine | join |
|---|---|---|---|---|
| plain: only the length | 7 | 9 | 12 | 19 |
| keep: decisions, dates, amounts, names | 13 | 15 | 9 | 31 |

It went with more facts for three methods and not for refine, whose room was full anyway. We also gave stuff the parts in reverse order, to see whether the first ones always win. It kept 9 facts instead of 13, spread over most parts. So "first come, first served" explains refine well and stuff only partly.

Would a higher limit repair all this? We did not test it. The model ignored "at most 150 words", so more room would give longer texts. With 24 part summaries, 19 were cut too, at 120 tokens.

### How we would build it for real

This is advice, not a result of our test.

1. **Does it fit? Start with stuff** and a strong model. Move on when the check shows losses, not because the document is "long". [Prompting long documents](#/l/8-building/prompting-long-documents) has the layout.
2. **Cut at headings**, not every so many characters. A fact cut in half is lost in both halves. See [chunking](#/l/9-rag/chunking).
3. **Extract, then write.** Let the map step fill a fixed form (decision, date, amount, owner), as in [document extraction](#/l/8-building/project-document-extraction). Join the forms by code. One last request turns the list into text.
4. **Check against the list.** You now have a fact list for every document. Ask again only for what is missing.
5. **Show the source.** Put the part number behind each statement, so a reader can look.

<figure class="hand-note">
<svg viewBox="0 0 440 110" role="img" aria-label="Parts become forms with facts. Code joins them into a list. One request writes the text. The check compares the text with the list and asks again for what is missing.">
  <text x="10" y="40" font-size="18">parts</text><path class="ink" d="M58 34 L84 34 M77 28 L86 34 L77 40"/>
  <text x="94" y="40" font-size="18">forms</text><path class="ink" d="M146 34 L172 34 M165 28 L174 34 L165 40"/>
  <text x="182" y="40" font-size="18">list (code)</text><path class="ink" d="M274 34 L300 34 M293 28 L302 34 L293 40"/>
  <text x="310" y="40" font-size="18">text</text>
  <path class="ink hl" d="M328 50 Q290 90 232 52 M244 54 L230 50 L234 64"/>
  <text x="252" y="98" font-size="17">all still there?</text>
</svg>
</figure>

An agent that shortens its own history does refine too, and can lose facts the same way. [Compaction](#/l/10-agents/compaction-build-it) is about that.

### Trade-offs

| Method | Take it when | Watch out for |
|---|---|---|
| Stuff | the document fits | parts that are never mentioned |
| Map-reduce | it does not fit, or speed matters | the joining step, and facts that need two parts |
| Refine | each part needs the ones before, as in a story | a full summary, a long chain, one bad step stays |
| Join | completeness matters more than length | long text, no common thread, repeats |

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The end of the document is missing | the reply was cut | the stop reason |
| Refine never mentions later parts | the summary is full | compare the text before and after each part |
| The old number is in the summary | a correction in a later part | a test document with a correction |
| The score is high, readers complain | patterns match the wrong sentence | read 20 facts that count as kept |
| A summary mentions "Part 3" or "Next part" | the model copies the prompt | search for words of your prompt |

### Harder exercises

1. Change `kept` so that all patterns of a fact must be in one sentence. Which of the false ones go away, and which true ones do you lose?
2. Write 12 facts for a report from your work before you summarise it. Then test the model you use there.

### Interview questions

**"Summarise 500-page contracts. How do you design it?"**
Ask what the reader decides with it: that gives the list of facts. Cut at sections, extract into a form with page numbers, join by code, write from the list. Test with contracts where a person marked the facts, and with one that has an amendment. Report missing and invented separately.

**"How do you evaluate a summary?"**
In two directions. From source to summary: the share of a fixed list of facts that is there. From summary to source: the share of statements that is supported. Code for numbers, dates and names, then a judge that was compared with people. [Golden datasets](#/l/11-evals/golden-datasets) covers the list.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

How do stuff, map-reduce, refine and a join by code share out the space for writing, and what does each lose?

<div slot="answer">

Stuff: one space for all, some parts get nothing. Map-reduce: a space for each part, but the last request squeezes them into one and loses again. Refine: the old summary fills the space, so later parts may never get in. Join: each part keeps its space, and the text gets long.

</div>
</recall-q>
<recall-q id="r2">

Why do you need two checks for a summary, and what does each start from?

<div slot="answer">

Missing facts: start from a list made from the source, and look in the summary. Invented facts: start from the statements of the summary, and look in the source. A summary with one true sentence passes the second and fails the first.

</div>
</recall-q>
<recall-q id="r3">

A check with patterns says that a fact is kept. How can it be wrong, and what do you do about it?

<div slot="answer">

The number can be there and belong to something else, such as 12% for bread and not for sales. Read a sample of the facts that count as kept, and report how many are wrong next to the score.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="chang-booookscore,kim-fables,anthropic-legal-summarization,google-cloud-long-document-summarization,anthropic-pricing"></res-list>
