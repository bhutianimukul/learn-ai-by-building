---
id: 9-rag/citations
title: Citations
build: A checker that reads the citations of an answer, tests that each one exists and supports its sentence, and adds them itself when the model does not.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["system-prompt"]
widget: citations
sources:
  - Anthropic, Citations | https://platform.claude.com/docs/en/build-with-claude/citations | opened 2026-12-26
  - Liu, Zhang and Liang, Evaluating Verifiability in Generative Search Engines | https://arxiv.org/abs/2304.09848 | 2023-04-19
  - Gao et al., Enabling Large Language Models to Generate Text with Citations | https://arxiv.org/abs/2305.14627 | 2023-05-24
  - Anthropic, Introducing Citations on the Anthropic API | https://claude.com/resources/articles/introducing-citations-api | 2025-06-23
---

An answer from [RAG](#/l/9-rag/rag-from-scratch) says "Any agent can extend a code once." Should the reader believe it? A **[[citation|citations]]** gives them a way to find out: a pointer from the sentence to the document that it rests on. But a model can write a pointer as easily as it writes a sentence, and both can be wrong. In this lesson you write the code that checks.

### What runs on this page

- **The documents** are the 25 short ones of the invented Brindle Lockers handbook. Each is one [[chunk|chunk]], so the document's id is the chunk's id.
- **The replies are a recording.** SmolLM2-1.7B-Instruct, a small open model, answered 36 new questions on 25 December 2026, on a rented server (AMD EPYC 7763). It got the best 2 documents by [BM25](#/l/9-rag/keyword-search-bm25) with each question. It always took the most likely next token.
- **20 questions have an answer in the handbook and 16 have none.** We wrote the questions and the facts that a right reply must contain before any search or model saw them. Half of the questions are for practice. The other half is [[held out|held-out-set]]: we use it once, at the end.
- **Your checker runs here**, on those replies and on anything you type.

## Predict

<predict-q id="p-cite" kind="number" answer="0" accept="0|zero|none|no">

The prompt ends its rules with: "After the sentence, put the id of the document it comes from in square brackets." The documents carry their ids in square brackets already: `[code-expired]`. The model gave 7 answers to its 36 prompts. To the other 29 it replied "Not in the documents."

How many of the 7 answers carry an id?

<div slot="reveal">

**None.** The model wrote the sentence and left out the rest, every time. It did not refuse the request or say that anything was missing.

We expect larger models to follow such a rule far more often. We did not test one, so we give no number. The point holds for every size: a rule in a prompt is a request. Only code can tell you whether it was met.

</div>
</predict-q>

## Play

The first answer below is one that we wrote, with four sentences that each go another way. Three things to try:

1. Repair the second sentence until it passes. The documents are one click away.
2. Choose "How long do both API keys work during a rotation?". Press **Let code add the ids**. The answer passes. Now read the document: is it the answer to the question?
3. Write a false sentence that passes. It is easier than you might hope.

<cite-lab id="cl"></cite-lab>

The player goes through the same answer, sentence by sentence, and asks you for each verdict.

<flow-player flow="cite-check" input-from="#cl" title="One verdict per sentence"></flow-player>

## The idea

A citation makes three promises. They break in different ways, and each needs its own check.

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="Three questions for a citation. Is there one? Does the id exist in the prompt? Does the document support the sentence? The first two are lookups. The third is a judgement.">
  <text x="12" y="34" font-size="20">1  is there one?</text>
  <text x="12" y="74" font-size="20">2  was that id in the prompt?</text>
  <text x="12" y="114" font-size="20">3  does the text say this?</text>
  <path class="ink" d="M272 24 Q288 28 286 50 Q286 60 296 60 Q286 62 286 72 Q286 84 272 86"/>
  <text x="308" y="66" font-size="18" class="soft">a lookup: certain</text>
  <path class="ink hl" d="M12 124 C80 129 160 120 236 125"/>
  <text x="256" y="114" font-size="18" class="soft">a judgement: never certain</text>
  <text x="12" y="166" font-size="17" class="soft">most systems check 1, some check 2</text>
</svg>
</figure>

Compare it with a foreign key in a database. The database guarantees that the row you point to exists. It does not know whether you pointed to the *right* row. Checks 1 and 2 are the foreign key. Check 3 is the part that no database does for you.

The unit is the **sentence**. One id at the end of a long answer tells the reader "it is somewhere in here". So the checker first cuts the answer into sentences, then gives each its own verdict: `ok`, `no citation`, `unknown id` (not in the prompt) or `not supported` (the document does not back it).

<predict-q id="p-scope" kind="choice">

An answer cites `[deploy]`. The handbook has a document with that id. It was not among the two documents in the prompt. What should the checker say?

- Fine: the document exists
- <span data-correct>Unknown id: the model cannot have read it</span>

<div slot="reveal">

The model saw two documents. If it names a third, it guessed the name, even if the guess hits a real document. So compare with the documents **in this prompt**, not with the whole index. The same rule keeps you from linking a user to a document that the search had filtered out for them.

</div>
</predict-q>

## Code along

Four steps: read, look up, compare, and then turn the whole thing round.

### Step 1: read the citations

Models put the id before the full stop, or after it. The first line below moves it in front, so that `It works. [a]` and `It works [a].` become the same thing. You write the two gaps.

<py-cell id="s1-read" title="Step 1 · one row per sentence" uses="cited_runs">
<script type="text/x-python" data-part="starter">
import re

def read_citations(answer):
    text = re.sub(r"([.!?])((?:\s*\[[^\[\]]+\])+)", r"\2\1", answer.strip())      # "x. [id]" -> "x [id]."
    rows = []
    for sentence in re.split(r"(?<=[.!?])\s+", text):
        ids = re.findall(____, sentence)                          # what stands between [ and ]
        claim = re.sub(r"\s*\[[^\[\]]+\]", "", sentence).strip()  # the sentence without them
        rows.append((claim, ids))
    return rows

print(read_citations("A code works for 72 hours. [code-expired] An agent can extend it [code-expired] [api-keys]. Good luck!"))

answers = [reply_of("cite", q["id"]) for q in ASKED if not is_refusal(reply_of("cite", q["id"]))]
with_id = sum(any(____ for claim, ids in read_citations(a)) for a in answers)
print(len(answers), "answers,", with_id, "with a citation")
</script>
<script type="text/x-python" data-part="solution">
import re

def read_citations(answer):
    text = re.sub(r"([.!?])((?:\s*\[[^\[\]]+\])+)", r"\2\1", answer.strip())      # "x. [id]" -> "x [id]."
    rows = []
    for sentence in re.split(r"(?<=[.!?])\s+", text):
        ids = re.findall(r"\[([^\[\]]+)\]", sentence)             # what stands between [ and ]
        claim = re.sub(r"\s*\[[^\[\]]+\]", "", sentence).strip()  # the sentence without them
        rows.append((claim, ids))
    return rows

print(read_citations("A code works for 72 hours. [code-expired] An agent can extend it [code-expired] [api-keys]. Good luck!"))

answers = [reply_of("cite", q["id"]) for q in ASKED if not is_refusal(reply_of("cite", q["id"]))]
with_id = sum(any(ids for claim, ids in read_citations(a)) for a in answers)
print(len(answers), "answers,", with_id, "with a citation")
</script>
<script type="text/x-python" data-part="check">
_r = read_citations("One. [a] Two [b] [c]. Three.")
assert len(_r) == 3, f"That answer has 3 sentences. Yours gave {len(_r)} rows."
assert _r[1][1] != ["b] [c"], "Your pattern ran from the first [ to the last ]. Between the brackets, allow anything except brackets: [^\\[\\]]+"
assert not any("[" in i for _, ids in _r for i in ids), f"The ids should come without their brackets. Yours: {[ids for _, ids in _r]}. Put a group ( ) around the part you want."
assert [ids for _, ids in _r] == [["a"], ["b", "c"], []], f"Expected [a], then [b, c], then nothing. Yours: {[ids for _, ids in _r]}."
assert (len(answers), with_id) == (7, 0), f"Expected 7 answers and 0 with an id. Yours: {len(answers)} and {with_id}. Count an answer when any of its rows has a list of ids that is not empty."
</script>
<div data-hint>The third line of the loop already holds a pattern for a bracket with its content. You need the same, with a group around the content.</div>
<div data-hint><code>r"\[([^\[\]]+)\]"</code> and <code>ids</code></div>
</py-cell>

0 of 7. If you had shipped the prompt and looked at three answers that read well, you might have missed it.

### Step 2: does the id exist?

`given` is a dictionary with the documents of this one prompt: id to text.

<py-cell id="s2-exists" title="Step 2 · look the ids up" uses="handbook">
<script type="text/x-python" data-part="starter">
def check_ids(ids, given):
    """None when all is well, else what is wrong."""
    if ____:
        return "no citation"
    if any(____ for i in ids):
        return "unknown id"
    return None

given = {doc: TEXTS[doc] for doc in ("code-expired", "change-locker")}
for ids in (["code-expired"], [], ["pricing-policy"], ["deploy"], ["code-expired", "deploy"]):
    print(ids, "->", check_ids(ids, given))
</script>
<script type="text/x-python" data-part="solution">
def check_ids(ids, given):
    """None when all is well, else what is wrong."""
    if not ids:
        return "no citation"
    if any(i not in given for i in ids):
        return "unknown id"
    return None

given = {doc: TEXTS[doc] for doc in ("code-expired", "change-locker")}
for ids in (["code-expired"], [], ["pricing-policy"], ["deploy"], ["code-expired", "deploy"]):
    print(ids, "->", check_ids(ids, given))
</script>
<script type="text/x-python" data-part="check">
_g = {"a": "Alpha.", "b": "Beta."}
assert check_ids([], _g) == "no citation", f"An empty list means that nothing was cited. Yours: {check_ids([], _g)!r}."
assert check_ids(["a"], _g) is None, f"a was in the prompt, so nothing is wrong. Yours: {check_ids(['a'], _g)!r}."
assert check_ids(["deploy"], _g) == "unknown id", "deploy is in the handbook but not in this prompt. Look the id up in `given`, not in TEXTS."
assert check_ids(["a", "z"], _g) == "unknown id", "One invented id among good ones is still invented. Use any(...), over all ids."
</script>
<div data-hint>An empty list counts as false in Python.</div>
<div data-hint><code>not ids</code> and <code>i not in given</code></div>
</py-cell>

### Step 3: does the document support the sentence?

Now the judgement. We start with the cheapest version that is worth having. Take the **key words** of the sentence: all words except small ones like *the* and *of*. Then ask two things of the document:

- What share of the key words does it contain?
- Does it contain **every** number and code? One wrong digit makes a sentence false, and hardly changes the share.

`key_words(text)` is supplied. It returns a set. Numbers and codes stay whole. Other words are cut to 5 letters, so that *replace* and *replaced* match. That is a crude form of [[stemming]].

<py-cell id="s3-support" title="Step 3 · compare words and numbers" uses="handbook,cite_check">
<script type="text/x-python" data-part="starter">
print(key_words("The backup battery is replaced every 3 years."), "\n")

def support(claim, source):
    """(share of the claim's key words that the source has, the claim's numbers that it lacks)"""
    claim, source = key_words(claim), key_words(source)
    share = len(____) / len(claim) if claim else 0.0
    missing = sorted(w for w in ____ if has_digit(w))
    return share, missing

doc = TEXTS["code-expired"]
print(doc, "\n")
for claim in ("A pickup code works for 72 hours after delivery.",
              "A pickup code works for 27 hours after delivery.",
              "The customer pays nothing for this."):
    print(support(claim, doc), claim)
</script>
<script type="text/x-python" data-part="solution">
print(key_words("The backup battery is replaced every 3 years."), "\n")

def support(claim, source):
    """(share of the claim's key words that the source has, the claim's numbers that it lacks)"""
    claim, source = key_words(claim), key_words(source)
    share = len(claim & source) / len(claim) if claim else 0.0
    missing = sorted(w for w in claim - source if has_digit(w))
    return share, missing

doc = TEXTS["code-expired"]
print(doc, "\n")
for claim in ("A pickup code works for 72 hours after delivery.",
              "A pickup code works for 27 hours after delivery.",
              "The customer pays nothing for this."):
    print(support(claim, doc), claim)
</script>
<script type="text/x-python" data-part="check">
_s = "Parcels wait 72 hours in the locker, and BX-210 lockers send an alert."
_got = support("Parcels wait 27 hours.", _s)
assert abs(_got[0] - 0.75) < 1e-9, f"3 of the 4 key words (parcels, wait, 27, hours) are in the source, so the share is 0.75. Yours: {_got[0]}. Divide by the number of key words in the claim, not in the source."
assert _got[1] == ["27"], f"27 is in the claim and not in the source. Yours: {_got[1]}. The other direction, source - claim, lists what the claim left out."
assert support("BX-200 lockers send an alert.", _s)[1] == ["bx-200"], "A code such as BX-200 counts as a number: it holds a digit."
assert support("", _s)[0] == 0.0, "An empty claim has no support."
</script>
<div data-hint>Both are sets. <code>a &amp; b</code> is what they share. <code>a - b</code> is what only <code>a</code> has.</div>
<div data-hint><code>claim &amp; source</code> and <code>claim - source</code></div>
</py-cell>

The second sentence shows why numbers get their own rule. "27 hours" still shares 6 of 7 key words with the document: 0.86.

How large must the share be? We looked at the 18 practice questions. The right replies all score 0.71 or more. Most wrong ones score 0.5 or less. We set the limit at **0.65** and then left it alone. To be exact about "held out": we had read all the replies before we wrote this check. The limit was chosen on the practice half only.

### Step 4: let code write the citation

The model wrote no ids. Do you need it to? Your code knows which documents were in the prompt, and it can now measure support. So for each sentence, pick the document that supports it best, and add that id. If none supports it enough, reject the answer.

We run this on the replies to the prompt *without* the rule "Not in the documents", because there the model answered all 36 questions. Many of those answers are inventions. That is a proper test.

<py-cell id="s4-attach" title="Step 4 · cite, or reject" uses="handbook,bm25,cited_runs,cite_check" needs="s1-read,s3-support">
<script type="text/x-python" data-part="starter">
INDEX = build_index(TEXTS)

def given_for(question):
    return {doc: TEXTS[doc] for doc, score in search(question, INDEX)[:2]}      # what was in the prompt

def cite_or_reject(answer, given, enough=0.65):
    cited = []
    for claim, _ in read_citations(answer):
        best = max(given, key=lambda i: ____)               # the id with the largest share
        share, missing = support(claim, given[best])
        if ____:                                            # too little support, or a number that is not there
            return None
        cited.append(f"{claim} [{best}]")
    return " ".join(cited)

def count(questions):
    n = {"right, passes": 0, "right, rejected": 0, "wrong, passes": 0, "wrong, rejected": 0}
    for q in questions:
        reply = reply_of("norule", q["id"])
        result = cite_or_reject(reply, given_for(q["text"]))
        n[("right" if is_right(q, reply) else "wrong") + (", passes" if result else ", rejected")] += 1
    return n

for q in PRACTICE[:3] + PRACTICE[10:13]:
    print(q["text"], "\n   ", cite_or_reject(reply_of("norule", q["id"]), given_for(q["text"])))
print(count(PRACTICE))
</script>
<script type="text/x-python" data-part="solution">
INDEX = build_index(TEXTS)

def given_for(question):
    return {doc: TEXTS[doc] for doc, score in search(question, INDEX)[:2]}      # what was in the prompt

def cite_or_reject(answer, given, enough=0.65):
    cited = []
    for claim, _ in read_citations(answer):
        best = max(given, key=lambda i: support(claim, given[i])[0])               # the id with the largest share
        share, missing = support(claim, given[best])
        if share < enough or missing:                       # too little support, or a number that is not there
            return None
        cited.append(f"{claim} [{best}]")
    return " ".join(cited)

def count(questions):
    n = {"right, passes": 0, "right, rejected": 0, "wrong, passes": 0, "wrong, rejected": 0}
    for q in questions:
        reply = reply_of("norule", q["id"])
        result = cite_or_reject(reply, given_for(q["text"]))
        n[("right" if is_right(q, reply) else "wrong") + (", passes" if result else ", rejected")] += 1
    return n

for q in PRACTICE[:3] + PRACTICE[10:13]:
    print(q["text"], "\n   ", cite_or_reject(reply_of("norule", q["id"]), given_for(q["text"])))
print(count(PRACTICE))
</script>
<script type="text/x-python" data-part="check">
_g = {"a": "Doors open at 08:00 every morning.", "b": "Lockers weigh 90 kilograms."}
assert cite_or_reject("Lockers weigh 90 kilograms.", _g) == "Lockers weigh 90 kilograms. [b]", f"Document b holds this sentence. Yours: {cite_or_reject('Lockers weigh 90 kilograms.', _g)!r}. Choose the id with the largest share: support(...)[0]."
assert cite_or_reject("Lockers weigh 95 kilograms.", _g) is None, "95 is in no document, so this answer must be rejected, although 2 of 3 words fit."
assert cite_or_reject("Bananas grow on tall plants.", _g) is None, "Nothing supports a sentence about bananas. Reject it when the share is below `enough`."
assert cite_or_reject("Doors open at 08:00. Bananas grow on plants.", _g) is None, "One sentence without support is enough to reject the answer."
assert count(PRACTICE) == {"right, passes": 8, "right, rejected": 0, "wrong, passes": 3, "wrong, rejected": 7}, f"Expected 8 right replies to pass, and 3 of the 10 wrong ones. Yours: {count(PRACTICE)}."
</script>
<div data-hint><code>support</code> returns a pair. The share is its first part.</div>
<div data-hint><code>support(claim, given[i])[0]</code>, and then <code>share &lt; enough or missing</code></div>
</py-cell>

On the practice half, all 8 right replies pass with an id, and 7 of the 10 wrong ones are stopped. Now the half that we did not use to choose the limit. Once:

<py-cell id="s4-held" title="The held-out half" uses="handbook,bm25,cited_runs,cite_check" needs="s1-read,s3-support,s4-attach">
<script type="text/x-python" data-part="starter">
print(count(HELD_OUT), "\n")
for q in HELD_OUT:
    reply = reply_of("norule", q["id"])
    result = cite_or_reject(reply, given_for(q["text"]))
    if bool(result) != is_right(q, reply):                  # the check and the truth disagree
        print("Q:", q["text"], "\n  ", result or "REJECTED, but right: " + reply)
</script>
</py-cell>

7 of 8 right replies pass, and 3 of 10 wrong ones. The three wrong ones now carry a citation. "You get 28 days of sick leave a year. [annual-leave]" points to a real document, which was in the prompt, and which holds the number 28. It is about holidays. The search had supplied `annual-leave` and `deploy`. `annual-leave` holds four of the sentence's six key words (0.67, just above the limit). A sentence like this is more dangerous *with* the citation than without.

## Break it

<break-it id="b1">

**Experiment 1: the right words, a false sentence.** Asked "Who is the head of engineering?", the model replied "The head of engineering is the second engineer." The document says: "the page goes to the second engineer after 30 minutes and to the head of engineering after 60." These are two people, and the document names neither.

<predict-q id="b1-p" kind="number" answer="1" accept="1|1.0|100%|all" tolerance="0.001">

What share of the sentence's key words does the document contain? Write a number from 0 to 1.

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · try to fool it" uses="handbook,cite_check" needs="s3-support">
<script type="text/x-python" data-part="starter">
tries = [("The head of engineering is the second engineer.", "on-call-2025"),
         ("An agent can not extend a code.", "code-expired"),
         ("A pickup code works for 24 hours after delivery.", "code-expired")]
# add your own: a false sentence, and a document that lets it pass

for claim, doc in tries:
    share, missing = support(claim, TEXTS[doc])
    print("passes  " if share >= 0.65 and not missing else "rejected", round(share, 2), missing, claim)
</script>
</py-cell>

<div slot="why">

**1.0, a perfect score** for the first sentence. All three false sentences pass: the third also scores 1.0, and the second 0.75.

- The first uses the document's words and joins them wrongly.
- The second adds *not*. One word turns the meaning round and costs only a quarter of the score, which leaves it above 0.65. The document says that an agent *can* extend a code.
- The third says 24 hours. The right number is 72. But 24 stands in the same document, two sentences later, about something else.

A set of words has no order and no grammar. So this check answers a smaller question than you want: "Is this sentence made of the document's material?" That stops a price that was invented from nothing. It does not stop a wrong combination. Say this wherever you report its numbers.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: drop the number rule.** It looks like a detail beside the share of words. Without it, on the held-out half, 3 of the 10 wrong replies passed *with* the rule in place.

<predict-q id="b2-p" kind="number" answer="5" accept="5|five">

How many of the 10 pass without it?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · words only" uses="handbook,bm25,cited_runs,cite_check" needs="s1-read,s3-support,s4-attach">
<script type="text/x-python" data-part="starter">
def words_only(answer, given):
    return all(max(support(claim, text)[0] for text in given.values()) >= 0.65 for claim, _ in read_citations(answer))

passed = 0
for q in HELD_OUT:
    reply, given = reply_of("norule", q["id"]), given_for(q["text"])
    if not is_right(q, reply) and words_only(reply, given):
        passed += 1
        print("new    " if cite_or_reject(reply, given) is None else "before ", reply[:95])
print(passed, "wrong replies pass")
</script>
</py-cell>

<div slot="why">

**Five.** The two new ones are the worst of the set. "The emergency number printed on each locker is 112": the handbook says that a number is printed there and never says which. And a restart guide for the BX-220, a locker that does not exist, copied from the BX-200.

An answer often lives in one word: a number, a date, a code, a name. A share treats that word like all the others. So give the words that carry the answer a rule of their own. In your field that may be drug names, clause numbers or currency codes.

</div>
</break-it>

## In real models

What we expect to last:

- **The three promises, and their order.** Present, existing, supporting. The first two are cheap and certain, so run them on every answer.
- **Pointers should be made by code.** What a model types can be wrong. What code copies from the document cannot be wrong in the same way.
- **Supported is not the same as right.** A reply can be true to the document and still not answer the question. The recording has one: asked how long *both* keys work, it says "The API key works for 90 days."
- **A citation raises trust, whether it earned it or not.** So a wrong one does more harm than none.

<right-now checked="2026-12-26">

**What an API can do for you.** Read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

- **Anthropic's Messages API** has a citations feature. You send each document as a block with `"citations": {"enabled": true}`. The reply comes as blocks of text, each with a list of citations: `cited_text`, `document_index`, and for plain text `start_char_index` and `end_char_index`. The documentation says that they "are guaranteed to contain valid pointers to the provided documents".
- **That covers promise 2.** It does not say that the passage supports the sentence.
- **Price and limits.** `cited_text` does not count as output tokens. Input grows slightly. Citations cannot be combined with structured outputs: the API returns an error 400.
- **For RAG** the page advises to put each chunk into its own plain text document if single sentences should be cited, or into a custom content document if a chunk should stay whole.

Source: [Anthropic: Citations](https://platform.claude.com/docs/en/build-with-claude/citations)

</right-now>

How good are citations in products that people use? A 2023 study had people check four search engines that write answers. On average, 51.5% of the sentences were fully supported by their citations, and 74.5% of the citations supported their sentence. The products have changed since. The two numbers are still the right ones to ask for.

### A case

Read the problem and decide before you open the card.

<wild-card id="endex-citations-not-prompts" ask></wild-card>

**What to do with this as an engineer**

1. Count today: how many answers of your system carry a citation, and how many ids were in the prompt?
2. If your provider has a citations feature, use it before you write a parser.
3. Check support, at least for numbers, dates and codes. Read 30 of the answers that pass.
4. Show the passage and not only a link. A reader checks a sentence, and does not open a 40-page file.
5. Decide what happens when a check fails: drop the sentence, refuse, or show it marked as unchecked. Write it down before the first incident.

## Go deeper

### Read every disagreement

The counts were 15 of 16 right replies through, and 6 of 20 wrong ones, over both halves. Here is each case in which the check and the truth disagree:

| Question | What the model said | Check | Why |
|---|---|---|---|
| How long do both API keys work? | "The API key works for 90 days." | passes | In the document, and the answer to another question |
| At what temperature do the latches stick? | The question itself, repeated | passes | A question is made of the document's words |
| Who is the head of engineering? | "…is the second engineer." | passes | Right words, wrong relation |
| How fast does a blocked badge stop working? | "…immediately." | passes | 4 of 5 words fit. The fifth is the answer, and wrong |
| How many days of sick leave? | "28 days of sick leave a year" | passes | The number belongs to annual leave |
| How often do we replace the SIM card? | "every 6 months" | passes | 6 stands in the text, as "6 hours" |
| How far back can we restore the database? | "…for 35 days", which is right | rejected | Said in other words: 0.43 |

Read the last row twice. The reply is right, and it is the one that a person would have written: it explains in the words of the question. A check on shared words punishes exactly that, and rewards copying.

A stricter limit of 0.7 would have stopped three of these six (the repeated question, the sick leave and the SIM card) without losing a right reply. We found that out after the held-out run, so it is a hint for the next test set and not a result. If you change the limit now and report the better number, you have tuned on your held-out half.

<figure class="hand-note">
<svg viewBox="0 0 460 140" role="img" aria-label="28 days of sick leave a year, with the id annual-leave. The number 28 and the word leave are in the document. The word sick is not.">
  <text x="12" y="36" font-size="20">28 days of sick leave a year [annual-leave]</text>
  <path class="ink hl" d="M12 45 Q28 49 42 44"/>
  <path class="ink no" d="M104 31 L142 28"/>
  <text x="12" y="82" font-size="18" class="soft">28, days, leave, year: in the document</text>
  <text x="12" y="112" font-size="18">sick: nowhere, and it is the whole question</text>
</svg>
</figure>

### Evidence in one place

"24 hours" passed because it stands somewhere in the document. A stricter rule: the evidence must stand in a few sentences *next to each other*. This is a sliding window, as in rate limiting. Write it and find its price.

<py-cell id="d1-near" title="Exercise · a window of sentences" uses="handbook,bm25,cited_runs,cite_check" needs="s1-read,s3-support,s4-attach">
<script type="text/x-python" data-part="starter">
import re

def near(claim, source, window, enough=0.65):
    """Do `window` sentences in a row support the claim?"""
    sentences = re.split(r"(?<=[.!?])\s+", source)
    for start in range(max(1, ____)):
        share, missing = support(claim, ____)
        if share >= enough and not missing:
            return True
    return False

def passes(answer, given, window):
    return all(any(near(claim, text, window) for text in given.values()) for claim, _ in read_citations(answer))

print("24 hours:", [near("A pickup code works for 24 hours after delivery.", TEXTS["code-expired"], w) for w in (1, 2, 3)])
for name, half in (("practice", PRACTICE), ("held out", HELD_OUT)):
    for window in (1, 2, 3, 9):
        ok = [is_right(q, reply_of("norule", q["id"])) for q in half if passes(reply_of("norule", q["id"]), given_for(q["text"]), window)]
        print(f"{name}, window {window}: {sum(ok)} of 8 right pass, {len(ok) - sum(ok)} of 10 wrong")
</script>
<script type="text/x-python" data-part="solution">
import re

def near(claim, source, window, enough=0.65):
    """Do `window` sentences in a row support the claim?"""
    sentences = re.split(r"(?<=[.!?])\s+", source)
    for start in range(max(1, len(sentences) - window + 1)):
        share, missing = support(claim, " ".join(sentences[start:start + window]))
        if share >= enough and not missing:
            return True
    return False

def passes(answer, given, window):
    return all(any(near(claim, text, window) for text in given.values()) for claim, _ in read_citations(answer))

print("24 hours:", [near("A pickup code works for 24 hours after delivery.", TEXTS["code-expired"], w) for w in (1, 2, 3)])
for name, half in (("practice", PRACTICE), ("held out", HELD_OUT)):
    for window in (1, 2, 3, 9):
        ok = [is_right(q, reply_of("norule", q["id"])) for q in half if passes(reply_of("norule", q["id"]), given_for(q["text"]), window)]
        print(f"{name}, window {window}: {sum(ok)} of 8 right pass, {len(ok) - sum(ok)} of 10 wrong")
</script>
<script type="text/x-python" data-part="check">
_s = "Alpha beats beta. Gamma eats delta. Omega sees sigma."
assert near("Omega sees sigma.", _s, 1), "The last sentence supports this. With window 1 there are 3 places to start: len(sentences) - window + 1."
assert not near("Alpha beats sigma omega.", _s, 1), "No single sentence holds these words together."
assert near("Gamma eats sigma.", _s, 2), "Sentences 2 and 3 together hold all of it."
assert not near("Alpha beats sigma omega.", _s, 2), "Alpha and omega stand three sentences apart, so a window of 2 must not see both."
assert near("Alpha beats beta.", _s, 9), "A window longer than the text should take the whole text."
</script>
<div data-hint>With 5 sentences and a window of 2, the window can start at 0, 1, 2 or 3.</div>
<div data-hint><code>len(sentences) - window + 1</code> and <code>" ".join(sentences[start:start + window])</code></div>
</py-cell>

A window of 2 stops "24 hours", and a window of 3 lets it through again. A window of 2 looks like progress. On the recorded replies it is not: right replies that pass fall from 8 to 7 on the practice half and from 7 to 5 on the held-out half, and the same number of wrong ones gets through. The lost ones say one thing with facts from two places, as good answers do. On our data the simpler rule wins. On documents of 40 pages, where any number stands *somewhere*, we would expect the opposite. Measure yours.

### Exact quotes

There is one kind of support that code can prove: the words are there, letter by letter. Ask the model to quote, then find the quote. White space may differ, because PDFs and web pages break lines where they like. Nothing else may.

<py-cell id="d2-quote" title="Exercise · find the quote" uses="handbook">
<script type="text/x-python" data-part="starter">
import re

def find_quote(quote, source):
    """(start, end) of the quote in the source, end not included. None if it is not there."""
    words = quote.split()
    if not words:
        return None
    hit = re.search(____.join(re.escape(w) for w in words), source)      # any white space between the words
    return ____ if hit else None

doc = TEXTS["code-expired"]
for quote in ("works for 72 hours", "works  for\n72 hours", "works for 24 hours"):
    at = find_quote(quote, doc)
    print(repr(quote), at, repr(doc[at[0]:at[1]]) if at else "not in the document")
</script>
<script type="text/x-python" data-part="solution">
import re

def find_quote(quote, source):
    """(start, end) of the quote in the source, end not included. None if it is not there."""
    words = quote.split()
    if not words:
        return None
    hit = re.search(r"\s+".join(re.escape(w) for w in words), source)      # any white space between the words
    return hit.span() if hit else None

doc = TEXTS["code-expired"]
for quote in ("works for 72 hours", "works  for\n72 hours", "works for 24 hours"):
    at = find_quote(quote, doc)
    print(repr(quote), at, repr(doc[at[0]:at[1]]) if at else "not in the document")
</script>
<script type="text/x-python" data-part="check">
assert find_quote("costs $5 (net)", "It costs $5 (net) a day.") == (3, 17), "The quote starts at 3 and ends before 17. Return hit.span()."
assert find_quote("costs $5", "It costs\n  $5 a day.") == (3, 13), "A line break and spaces in the source should match one space in the quote: join the words with \\s+."
assert find_quote("costs 5", "It costs $5 a day.") is None, "A changed quote is not a quote."
assert find_quote("a b", "ab") is None, "Two words need white space between them: \\s+ and not \\s*."
assert find_quote("  ", "abc") is None, "An empty quote is found nowhere."
</script>
<div data-hint>A match object knows where it is: <code>hit.span()</code>.</div>
<div data-hint><code>r"\s+"</code> and <code>hit.span()</code></div>
</py-cell>

"works for 24 hours" fails here, which no word count achieved. The positions let you highlight the passage in the original, and they are what an API with citations returns (`start_char_index`, and `end_char_index` that is not included). The price: the model must copy without a mistake, quotes cost output tokens, and a true quote can still be placed beside a sentence that it does not support.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="Three levels of checking support: exact quote, certain but strict. Shared words, cheap and easy to fool. A model as judge, reads meaning, costs a call and makes mistakes.">
  <text x="12" y="34" font-size="20">exact quote</text>
  <text x="190" y="34" font-size="17" class="soft">certain. only for copies</text>
  <text x="12" y="76" font-size="20">shared words</text>
  <text x="190" y="76" font-size="17" class="soft">cheap. easy to fool</text>
  <text x="12" y="118" font-size="20">a model as judge</text>
  <text x="190" y="118" font-size="17" class="soft">reads meaning. costs a call, errs too</text>
  <path class="ink hl" d="M10 127 Q80 133 152 126"/>
</svg>
</figure>

### Two numbers for a whole system

The study above names two measures. You know their names from [retrieval metrics](#/l/9-rag/retrieval-metrics):

- **Citation precision**: of all citations, the share that supports its sentence.
- **Citation recall**: of all sentences, the share that is fully supported by its citations.

Take the answer that we wrote in Play. It has four sentences. Three carry a citation, and one of those three holds. Precision is 1/3 and recall is 1/4.

You need both. A system that cites one safe sentence and leaves nine bare has perfect precision. A system that puts all documents behind every sentence gets a good recall, and helps nobody to check anything. The 2023 paper by Gao and others built a benchmark from this idea. On one of its question sets, even the best models lacked complete support half of the time.

### Why did the model not cite?

We can say what happened and only guess why. The same model followed another rule in the same prompt, "reply exactly: Not in the documents", 29 times. So it did read the rules. The missing one stood last and asked for something in addition to an answer. A model of this size follows some instructions and drops others, and nothing in the reply tells you which.

We did not change the prompt afterwards to get a nicer number. If this were your system, these would be the next things to try, in this order:

1. **Do it in code**, as in step 4. The model does not have to know that ids exist.
2. **Use the provider's feature**, if there is one.
3. **Show an example** of an answer with an id. [Prompting with examples](#/l/8-building/prompting-examples) shows how to measure that.
4. **Ask for a structure**: a list of objects with `sentence` and `ids`, and an `enum` of the ids of this prompt. With [structured output](#/l/8-building/structured-output) an unknown id becomes impossible. An unsuitable one does not.
5. **Take a stronger model**, and count again.

One more surprise is in the recording. To "How do I restart a BX-220?", the prompt with the rule was refused, and the prompt with the rule *and* the request to cite was answered with the guide for another locker. One added sentence about format changed what was answered. Rerun all your checks after every change of the prompt, also after a harmless one.

### What to use as an id

- **Short and readable** beats a long random key: fewer tokens to copy, fewer digits to get wrong. If your keys are long, number the documents `1`, `2`, `3` in the prompt and map them back in code.
- **Stable for the reader.** The answer may be read again in a month. Store the document's version with the citation, or the link will show another text than the one that was cited.
- **Never a URL written by the model.** Let it name an id, and let code look the link up.
- **Ids in documents are data.** A document may contain text in square brackets, and an attacker can write `[security-policy]` into one. Your lookup in `given` limits the damage to documents that were in the prompt. More on this in [Prompt attacks](#/l/8-building/prompt-attacks).

### When shared words are not enough

The next step up is a model that reads the sentence and the passage and answers one question: does the passage say this? That handles *not*, other words for the same thing, and wrong combinations. It costs a call per claim, and it makes mistakes of its own, so you must measure it against people's judgements first. [Faithfulness](#/l/9-rag/faithfulness) cuts answers into claims and does this.

Keep the cheap checks in front. A missing id or an invented number needs no judge, and code finds it without a model call, the same way each time.

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| Every citation counts as invented | The model wrote `[Code-Expired]` or `[document code-expired]` | Print the raw ids. Compare after lower case and trimming, and be careful with more |
| An answer in the middle has no id, but the reader sees one | The sentence splitter broke at "e.g." or "a.m." | Print the rows of `read_citations` |
| Links to documents that the user may not open | Ids were checked against the index, not against the prompt | Test with an id outside the prompt |
| Good answers are rejected in one language only | The list of small words and the 5-letter cut are English | Run the counts per language |
| Support looks fine, and users complain | The check rewards copying and cannot see wrong combinations | Read 30 passing answers |
| The cited text is not on the page any more | The document changed after the answer | Store the version or a hash |

### Interview questions

**How do you make sure that a RAG answer's citations are right?** Three checks per sentence. Is there one? Was the id among the documents in this prompt? Does the text support the sentence? The first two are lookups. For the third, exact match for quotes, a strict rule for numbers and codes, and for the rest a model as judge that has been compared with people. Then report citation precision and recall.

**Why not simply ask the model to cite?** It may not do it, and it may do it wrongly. In our recording a small model was asked 36 times and cited 0 times. A provider's feature or your own code makes the pointer certain. Support remains to be checked.

**Your API guarantees valid citations. What is left to test?** Whether the passage supports the sentence, whether the sentence answers the question, and whether important sentences have no citation.

**Code adds the citation after the fact. What is the risk?** It finds a passage that *resembles* the sentence, not the one that the model used. If the model invented something plausible, you may decorate it with a source. In our test 6 of 20 wrong replies passed. So the limit must be tested on wrong answers, not only on right ones.

**The support check rejects 10% of good answers. Do you loosen it?** Look at both sides. Loosening lets more unsupported sentences through. What each mistake costs in this product decides, and [Saying "I don't know"](#/l/9-rag/saying-i-dont-know) turns that into a number.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Which three questions do you ask of a citation, and which of them can code answer with certainty?

<div slot="answer">

Is there one? Was the id in this prompt? Does the text support the sentence? The first two are lookups and certain. The third is a judgement.

</div>
</recall-q>
<recall-q id="r2">

A sentence has a valid id and all its key words are in the document. Name two ways in which it can still be false.

<div slot="answer">

It can join the words wrongly (the head of engineering "is" the second engineer), add a *not*, or use a number that stands in the document about something else.

</div>
</recall-q>
<recall-q id="r3">

Why does an unknown id mean "not in this prompt" and not "not in our index"?

<div slot="answer">

The model can only have read what was in the prompt. Any other id is a guess, even if it hits a real document, and it may point to one that this user must not see.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-citations-docs,liu-verifiability-2023,gao-alce-2023,anthropic-reduce-hallucinations"></res-list>
