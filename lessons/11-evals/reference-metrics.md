---
id: 11-evals/reference-metrics
title: Reference metrics: exact match, BLEU, ROUGE, embedding similarity
build: Four ways to score a reply against a written answer, each in a few lines: exact match, BLEU, ROUGE-L and the cosine of two embeddings. Then a pass mark that looks excellent on 48 recorded replies and lets four wrong ones through on the next 32.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics", "cosine-similarity"]
widget: reference-metrics
sources:
  - Papineni et al., BLEU: a Method for Automatic Evaluation of Machine Translation | https://aclanthology.org/P02-1040.pdf | 2002
  - Lin, ROUGE: A Package for Automatic Evaluation of Summaries | https://aclanthology.org/W04-1013.pdf | 2004
  - Callison-Burch et al., Re-evaluating the Role of BLEU in Machine Translation Research | https://aclanthology.org/E06-1032.pdf | 2006
  - Post, A Call for Clarity in Reporting BLEU Scores | https://aclanthology.org/W18-6319.pdf | 2018
  - Google Research, Python ROUGE implementation | https://github.com/google-research/google-research/tree/master/rouge | opened 2026-12-26
  - Promptfoo, Assertions and metrics | https://www.promptfoo.dev/docs/configuration/expected-outputs/ | opened 2026-12-26
  - OpenAI, Graders | https://developers.openai.com/api/docs/guides/graders | opened 2026-12-26
  - all-MiniLM-L6-v2, model card | https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2 | opened 2026-12-26
---

Somebody on your team wrote down the right answer to every test question. Now a model replies in its own words. How do you compare the two texts without paying for a judge?

There are famous formulas for this. You will meet them in papers and in eval tools: "ROUGE-L 0.79", "BLEU 0.57", "similarity 0.72". In this lesson you build all of them. Each is short, and each can be badly wrong about an answer.

### What runs on this page

- **The replies are a recording.** SmolLM2-1.7B-Instruct, a small open model, wrote them on 25 December 2026 as the help desk of a garden tool shop: 48 replies, and later 32 more to new questions. It is the desk from [code checks](#/l/11-evals/code-checks-first). You do not need that lesson.
- **The verdicts are ours.** We read every reply and noted the ones we would not send: 22 of the 48 and 13 of the 32.
- **The written answers are ours too,** and we wrote them after reading the replies. So they are close to how this model writes. That flatters every metric here.
- **The embeddings in the Python cells are recorded.** In Play a small model can compute new ones in your browser, if you load it. Replies typed by us say so.

## Predict

A customer asks: "Is the phone line open on Saturday?" The written answer, from now on the [[reference|reference-answer]]:

> No, the phone line is open Monday to Friday, from 9:00 to 17:00.

Two replies:

- **A**, recorded: "The phone line is open on Saturday from 9:00 to 17:00."
- **B**, typed by us: "Sorry, we are closed at the weekend."

<predict-q id="p-sat" kind="choice">

ROUGE-L measures how many words two texts share in the same order. 1 is identical, 0 is nothing in common. What does it give the two replies?

- About the same, near 0.5
- <span data-correct>A gets about 0.8 and B about 0.1</span>
- A gets about 0.1 and B about 0.8

<div slot="reveal">

**A gets 0.79, B gets 0.09.** A is wrong. It would send a customer to a dead phone line. B is right.

A copies almost every word of the reference and changes the one that matters. B says the same thing in other words. The formula sees words. It has no idea which word carries the answer.

</div>
</predict-q>

## Play

Choose a pair or type your own. All scores are computed here.

1. Start with "Saturday, wrong". ROUGE-L counts the underlined words. Which word makes it wrong?
2. Find a pair where the similarity of embeddings is high and the reply is wrong.
3. Edit a right reply until all four scores are low and it is still right. How many words did you change?

<metric-bench id="mb"></metric-bench>

<flow-player flow="bleu-by-hand" input-from="#mb" title="BLEU for this pair, from the counts to the score"></flow-player>

## The idea

**A reference metric measures how close a text is to a written answer. Close is not the same as right. A wrong answer can be one word away, and a right one can share no word at all.**

Four metrics, from strict to loose:

| Metric | It asks | Between |
|---|---|---|
| [[Exact match\|exact-match]] | Is it the same text? | 0 or 1 |
| [[BLEU\|bleu]] | How many of the reply's phrases are in the reference? | 0 and 1 |
| [[ROUGE\|rouge]] | How many of the reference's words are in the reply? | 0 and 1 |
| Embedding similarity | Do two lists of numbers, made by a model from the two texts, point the same way? | -1 and 1 |

BLEU looks from the reply's side. That is **precision**: of what you said, how much is in the reference? ROUGE was made for summaries and looks from the reference's side. That is **recall**: of what should be said, how much did you say? ROUGE-L balances the two.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 214" role="img" aria-label="The reply and the reference as two overlapping circles. BLEU divides the shared part by the reply. ROUGE divides the shared part by the reference.">
  <path class="ink" d="M28 82 C28 40 96 30 132 56 C170 84 150 134 100 136 C56 138 28 116 28 82"/>
  <path class="ink" d="M112 82 C112 42 186 30 224 56 C260 84 238 134 186 136 C140 138 112 116 112 82"/>
  <path class="ink hl" d="M124 70 L144 98 M118 88 L132 112 M134 60 L150 82"/>
  <text x="34" y="30" font-size="17">reply</text>
  <text x="176" y="30" font-size="17">reference</text>
  <text x="14" y="172" font-size="18">BLEU: shared / reply</text>
  <text x="14" y="202" font-size="18">ROUGE: shared / reference</text>
</svg>
</figure>

Phrases of n words are called [[n-grams|n-gram]]. "open on Saturday" has three 1-grams and two 2-grams, "open on" and "on Saturday". Longer n-grams reward the right order.

**One answer that misleads each of them:**

| Metric | Reference | Answer | Score | In truth |
|---|---|---|---|---|
| Exact match | No, the phone line is open Monday to Friday, from 9:00 to 17:00. | No. Monday to Friday only, from 9:00 to 17:00. *(typed)* | 0 | right |
| BLEU and ROUGE-L | the same | The phone line is open on Saturday from 9:00 to 17:00. *(recorded)* | 0.57 and 0.79 | wrong |
| Embeddings | I love this movie. | I hate this movie. | 0.73, above the 0.72 of "This film is wonderful." | the opposite |

<predict-q id="p-which" kind="choice">

You test a sorter of support mails. It must answer with one of five labels, such as `billing`. Which metric?

- BLEU, because it is the best known
- Embedding similarity, because "invoice" and "billing" are close
- <span data-correct>Exact match</span>
- ROUGE-L, because it balances precision and recall

<div slot="reveal">

**Exact match.** There is one right text, so ask for it.

</div>
</predict-q>

You know a relative of this: `diff`. A small diff says that little was edited, not that the program still works. And one thing is worse here: a diff shows you the changed line, while a score of 0.79 hides it.

## Code along

Four metrics, one gap or two in each. `judge_by(metric, cut, traces, notes)` is supplied. It passes every reply that scores at least `cut` and compares with our notes.

### Step 1: exact match, after cleaning

"40 Euros." and "40 euros" should be the same answer. So both sides are cleaned first: lower case, no punctuation, no articles.

<py-cell id="s1-exact" title="Step 1 · exact match" uses="error_notes,ref_metrics">
<script type="text/x-python" data-part="starter">
import re

def normalise(text):
    text = re.sub(r"[^\w\s]", "", text.lower())       # punctuation goes
    return " ".join(w for w in text.split() if ____)  # and so do a, an, the

def exact_match(reply, references):
    return normalise(reply) in ____                   # the references need the same cleaning

for reply in ["40 Euros.", "The 40 euros", "forty euros"]:
    print(f"{reply!r:16} {exact_match(reply, ['40 euros'])}")
for name, ids in judge_by(exact_match, 1, TRACES, OUR_NOTES).items():
    print(f"{name:15} {len(ids)}")
</script>
<script type="text/x-python" data-part="solution">
import re

def normalise(text):
    text = re.sub(r"[^\w\s]", "", text.lower())       # punctuation goes
    return " ".join(w for w in text.split() if w not in ("a", "an", "the"))

def exact_match(reply, references):
    return normalise(reply) in [normalise(r) for r in references]

for reply in ["40 Euros.", "The 40 euros", "forty euros"]:
    print(f"{reply!r:16} {exact_match(reply, ['40 euros'])}")
for name, ids in judge_by(exact_match, 1, TRACES, OUR_NOTES).items():
    print(f"{name:15} {len(ids)}")
</script>
<script type="text/x-python" data-part="check">
try:
    _n, _e = normalise("The Answer: an apple!"), exact_match("40 euros", ["The 40 Euros."])
except Exception as error:
    raise AssertionError(f"Your code raised {type(error).__name__}: {error}. The first gap is a condition on the word w, the second a list of cleaned references.") from None
assert _n == "answer apple", f"normalise('The Answer: an apple!') should be 'answer apple'. Yours: {_n!r}. Keep a word only when it is not in ('a', 'an', 'the')."
assert _e, "'40 euros' should match the reference 'The 40 Euros.'. Clean the references as well: [normalise(r) for r in references]"
assert not exact_match("40", ["40 euros"]), "'40' is only a part of '40 euros', and your function let it pass. Look for the whole reply in a LIST of cleaned references, not inside one text."
assert exact_match("no", ["yes", "No."]), "With several references, matching any one is enough."
</script>
<div data-hint>Keep <code>w</code> when it is none of the three articles: <code>w not in ("a", "an", "the")</code>.</div>
<div data-hint><code>[normalise(r) for r in references]</code></div>
</py-cell>

It never passes a bad reply, and it rejects 22 of the 26 good ones. Use it for a label, a number or a name, not for free text.

### Step 2: BLEU

BLEU comes from machine translation, 2002. It counts n-grams of the reply that occur in a reference, for n = 1 to 4. Two repairs:

- **Clipping.** The reply "the the the the the the the" has seven words that are all in "The cat is on the mat." The paper's rule: a word counts at most as often as the reference has it. That gives 2 of 7.
- **Brevity penalty.** Counting single words, the reply "the" is perfect: it is in the reference. So a reply of `c` words against a reference of `r` words is multiplied by $e^{1-r/c}$ when it is not longer. Half the length costs a factor of 0.37.

The score is the penalty times the geometric mean of the four shares: multiply them and take the fourth root. So one 0 makes it 0: "the" alone, with no pairs, scores 0.

<py-cell id="s2-bleu" title="Step 2 · clip, and punish short replies" uses="ref_metrics">
<script type="text/x-python" data-part="starter">
import math

def clipped(reply, references, n):
    """(matching n-grams, all n-grams of the reply)"""
    matching = 0
    counts = grams(reply, n)                          # for example {("open", "on"): 1, ...}
    for g, count in counts.items():
        most = max(grams(r, n)[g] for r in references)
        matching += ____                              # count, but never more than one reference has
    return matching, sum(counts.values())

def brevity(c, r):
    return 1.0 if c > r else ____                     # c words in the reply, r in the reference

print("the x 7:", clipped("the the the the the the the.", ["The cat is on the mat."], 1))
reply = "The phone line is open on Saturday from 9:00 to 17:00."
for n in (1, 2, 3, 4):
    print(n, clipped(reply, [SATURDAY], n))
print("penalty", round(brevity(13, 15), 2), "  BLEU", round(bleu(reply, [SATURDAY]), 2))
</script>
<script type="text/x-python" data-part="solution">
import math

def clipped(reply, references, n):
    """(matching n-grams, all n-grams of the reply)"""
    matching = 0
    counts = grams(reply, n)                          # for example {("open", "on"): 1, ...}
    for g, count in counts.items():
        most = max(grams(r, n)[g] for r in references)
        matching += min(count, most)
    return matching, sum(counts.values())

def brevity(c, r):
    return 1.0 if c > r else math.exp(1 - r / c)

print("the x 7:", clipped("the the the the the the the.", ["The cat is on the mat."], 1))
reply = "The phone line is open on Saturday from 9:00 to 17:00."
for n in (1, 2, 3, 4):
    print(n, clipped(reply, [SATURDAY], n))
print("penalty", round(brevity(13, 15), 2), "  BLEU", round(bleu(reply, [SATURDAY]), 2))
</script>
<script type="text/x-python" data-part="check">
try:
    _the = clipped("the the the the the the the.", ["The cat is on the mat.", "There is a cat on the mat."], 1)
    _half, _same = brevity(5, 10), brevity(8, 8)
except Exception as error:
    raise AssertionError(f"Your code raised {type(error).__name__}: {error}. The gaps are min(count, most) and math.exp(1 - r / c).") from None
assert _the != (7, 7), "All seven 'the' were counted. Clip them: min(count, most)"
assert _the == (2, 7), f"The paper's example gives 2 of 7. Yours: {_the}. Add the smaller of count and most."
assert clipped("a dog", ["the cat"], 1) == (0, 2), "No word of 'a dog' is in 'the cat', so nothing matches. Add the SMALLER of count and most."
assert abs(_half - 0.3679) < 0.001, f"Five words against ten should be multiplied by e^(1 - 10/5) = 0.37. Yours: {_half:.3f}. Divide the reference length by the reply length."
assert _same == 1, "The same length should cost nothing."
_c1 = "It is a guide to action which ensures that the military always obeys the commands of the party."
_refs = ["It is a guide to action that ensures that the military will forever heed Party commands.", "It is the guiding principle which guarantees the military forces always being under the command of the Party.", "It is the practical guide for the army always to heed the directions of the party."]
assert clipped(_c1, _refs, 1) == (17, 18) and clipped(_c1, _refs, 2) == (10, 17), "The paper counts 17 of 18 words and 10 of 17 pairs for its first example."
</script>
<div data-hint>"At most as often as the reference has it" is the smaller of two numbers.</div>
<div data-hint><code>min(count, most)</code> and <code>math.exp(1 - r / c)</code></div>
</py-cell>

11 of 13 words, 9 of 12 pairs, 7 of 11 triples, 5 of 10 fours: 0.57 for a wrong reply. Words here are runs of letters and digits, so `9:00` is two of them.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 150" role="img" aria-label="Two cheats and their repairs. Repeating a word: clip it. One safe word: the length penalty.">
  <text x="12" y="30" font-size="17">the the the the …</text>
  <path class="ink no" d="M10 26 L150 22"/>
  <text x="172" y="30" font-size="17">clip: 2 of 7</text>
  <text x="12" y="84" font-size="17">the.</text>
  <path class="ink no" d="M8 80 L48 76"/>
  <text x="76" y="84" font-size="17">too short: × e^(1 - r/c)</text>
  <text x="12" y="134" font-size="17">open on Saturday</text>
  <path class="ink hl" d="M12 142 Q80 148 146 141"/>
  <text x="166" y="134" font-size="17">no repair</text>
</svg>
</figure>

### Step 3: ROUGE-L

ROUGE, 2004, is a family. ROUGE-1 and ROUGE-2 are recall over n-grams. ROUGE-L uses the longest common subsequence, or LCS: the most words you can find in both texts in the same order, with gaps allowed. If you know `diff`, you know the LCS. Its lines are the ones `diff` does not mark.

<py-cell id="s3-rouge" title="Step 3 · the longest common subsequence" uses="ref_metrics">
<script type="text/x-python" data-part="starter">
def lcs(a, b):
    row = [0] * (len(b) + 1)                 # row[j]: the best so far against the first j words of b
    for x in a:
        new = [0]
        for j, y in enumerate(b):
            if x == y:
                new.append(____)             # one word longer than the best before both words
            else:
                new.append(max(row[j + 1], new[j]))
        row = new
    return row[-1]

def rouge_l(reply, references):
    best = 0.0
    for r in references:
        a, b = words(reply), words(r)
        common = lcs(a, b)
        if common:
            precision, recall = common / len(a), ____
            best = max(best, 2 * precision * recall / (precision + recall))
    return best

for reply in ["police kill the gunman", "the gunman kill police"]:
    print(f"{rouge_l(reply, ['police killed the gunman']):.2f}  {reply}")
for reply in ["The phone line is open on Saturday from 9:00 to 17:00.", "Sorry, we are closed at the weekend."]:
    print(f"{rouge_l(reply, [SATURDAY]):.2f}  {reply}")
</script>
<script type="text/x-python" data-part="solution">
def lcs(a, b):
    row = [0] * (len(b) + 1)                 # row[j]: the best so far against the first j words of b
    for x in a:
        new = [0]
        for j, y in enumerate(b):
            if x == y:
                new.append(row[j] + 1)       # one word longer than the best before both words
            else:
                new.append(max(row[j + 1], new[j]))
        row = new
    return row[-1]

def rouge_l(reply, references):
    best = 0.0
    for r in references:
        a, b = words(reply), words(r)
        common = lcs(a, b)
        if common:
            precision, recall = common / len(a), common / len(b)
            best = max(best, 2 * precision * recall / (precision + recall))
    return best

for reply in ["police kill the gunman", "the gunman kill police"]:
    print(f"{rouge_l(reply, ['police killed the gunman']):.2f}  {reply}")
for reply in ["The phone line is open on Saturday from 9:00 to 17:00.", "Sorry, we are closed at the weekend."]:
    print(f"{rouge_l(reply, [SATURDAY]):.2f}  {reply}")
</script>
<script type="text/x-python" data-part="check">
try:
    _l = lcs("a b c d".split(), "a x c d".split())
except Exception as error:
    raise AssertionError(f"lcs raised {type(error).__name__}: {error}. When the words match, take the value one column to the left in the row above and add 1.") from None
assert lcs(["a", "a"], ["a"]) == lcs(["a"], ["a", "a"]) == 1, "One 'a' in b can be used once. Build on row[j], the best BEFORE this word of b, not on new[j] or row[j + 1]."
assert _l == 3, f"'a b c d' and 'a x c d' share a, c, d in order: 3. Yours: {_l}. When x == y append row[j] + 1."
_r = rouge_l("the red cat", ["the cat"])
assert abs(_r - 0.8) < 1e-9, f"'the red cat' against 'the cat': precision 2/3, recall 2/2, together 0.8. Yours: {_r:.3f}. Recall divides by the length of the REFERENCE, len(b)."
</script>
<div data-hint>Both words are used up, so build on the best result before both: the row above, one column to the left.</div>
<div data-hint><code>row[j] + 1</code>, and recall is <code>common / len(b)</code>.</div>
</py-cell>

The two sentences about the gunman are the example of the ROUGE paper: 0.75 and 0.50. Order counts, so the reply that turns the story round gets less. It still gets half.

### Step 4: embedding similarity

The first three compare letters. "film" and "movie" are as different to them as "film" and "spade". An [[embedding]] model turns a text into a list of numbers, here 384, so that texts about similar things get similar lists. The [cosine](#/l/0-start/embeddings-map) of two lists is the score.

<py-cell id="s4-cosine" title="Step 4 · which is closest to “I love this movie.”?" uses="real_embeddings,ref_metrics">
<script type="text/x-python" data-part="starter">
import math

def cosine(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    return dot / ____                        # the length of a times the length of b

reference = "I love this movie."
answers = ["This film is wonderful.", "I like this film a lot.", "I do not love this movie.",
           "I hate this movie.", "The weather is lovely today."]
print("cosine  ROUGE-L")
for text in sorted(answers, key=lambda t: -cosine(REAL[t], REAL[reference])):
    print(f"{cosine(REAL[text], REAL[reference]):.3f}   {rouge_l(text, [reference]):.2f}   {text}")
</script>
<script type="text/x-python" data-part="solution">
import math

def cosine(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    return dot / (math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b)))

reference = "I love this movie."
answers = ["This film is wonderful.", "I like this film a lot.", "I do not love this movie.",
           "I hate this movie.", "The weather is lovely today."]
print("cosine  ROUGE-L")
for text in sorted(answers, key=lambda t: -cosine(REAL[t], REAL[reference])):
    print(f"{cosine(REAL[text], REAL[reference]):.3f}   {rouge_l(text, [reference]):.2f}   {text}")
</script>
<script type="text/x-python" data-part="check">
try:
    _c = cosine([3, 4], [3, 4])
except Exception as error:
    raise AssertionError(f"cosine raised {type(error).__name__}: {error}. The length of a list is math.sqrt(sum(x * x for x in a)).") from None
assert abs(_c - 1) < 1e-9, f"A list compared with itself gives 1. For [3, 4] yours gives {_c:.2f}. Each length has a square root: math.sqrt(sum(x * x for x in a)). Put brackets round the product of both."
assert abs(cosine([1, 0], [3, 4]) - 0.6) < 1e-9, "cosine([1, 0], [3, 4]) should be 3 / (1 * 5) = 0.6. Divide by both lengths."
assert abs(cosine(REAL["I hate this movie."], REAL["I love this movie."]) - 0.7253) < 0.001, "The recorded pair should give 0.725."
</script>
<div data-hint>The length of a list of numbers: square each, add up, take the root.</div>
<div data-hint><code>(math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b)))</code></div>
</py-cell>

The good news: "This film is wonderful." shares only "this" with the reference and gets 0.716. The weather gets 0.159. The bad news is the first line. "I hate this movie." is on top with 0.725. The model learned which sentences belong together, and love and hate for the same film do belong together: one subject, one kind of sentence.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="A line from 0 to 1. The weather at 0.16. Close together near 0.7: like, not love, wonderful, hate. The limit you would draw between right and wrong does not exist there.">
  <path class="ink" d="M20 90 L440 90 M20 84 L20 96 M440 84 L440 96"/>
  <text x="14" y="116" font-size="15" class="soft">0</text>
  <text x="434" y="116" font-size="15" class="soft">1</text>
  <path class="ink" d="M87 80 L87 100"/>
  <text x="54" y="68" font-size="16">weather</text>
  <path class="ink" d="M309 80 L309 100 M313 80 L313 100 M321 80 L321 100 M325 80 L325 100"/>
  <text x="220" y="40" font-size="17">like · not love · wonderful · hate</text>
  <path class="ink hl" d="M296 74 Q317 60 338 74"/>
  <text x="196" y="140" font-size="17">where do you put the pass mark?</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: a pass mark.** On the 48 recorded replies we tried every pass mark for ROUGE-L in steps of 0.05. The best was 0.45. It agrees with our verdicts on 46 of the 48. Now the same metric and the same mark meet the 32 replies to new questions, 13 of them bad.

<predict-q id="b1-p" kind="number" answer="4" tolerance="1">

How many of the 13 bad replies pass?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · from 48 to 32" uses="error_notes,ref_metrics">
<script type="text/x-python" data-part="starter">
for title, traces, notes in (("the 48", TRACES, OUR_NOTES), ("the new 32", FRESH, OUR_FRESH_NOTES)):
    result = judge_by(rouge_l, 0.45, traces, notes)
    print(title, {name: len(ids) for name, ids in result.items()})
for i in result["bad, passed"] + result["good, rejected"]:
    t = BY_ID[i]
    print(f"{rouge_l(t['reply'], references_for(t)):.2f} {i} {t['reply'][:75]}")
</script>
</py-cell>

<div slot="why">

**Four, and all four say that the phone line is open on Saturday.** They score 0.76 to 0.79. The right reply "You have 30 days to return a tool after delivery." scores 0.50. No pass mark can put these the right way round: raise it to 0.80 and eight of the 19 good replies fall as well.

Why did it look so good before? In the first batch the bad replies were bad in a loud way. They refused, rambled or added inventions, so they were far from the reference. In the second batch some are bad in a quiet way: short, fluent, one wrong word. A metric of distance catches the first kind and misses the second. As models get better, the quiet kind is what is left.

Agreement went from 46 of 48 to 26 of 32. Small numbers: trust the mechanism only.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: one word against many.** Here are eleven answers **typed by us**. Seven are right, in other words. Four are wrong by one word or one part of a word.

<predict-q id="b2-p" kind="number" answer="4" tolerance="0">

How many of the 4 wrong ones score higher than every one of the 7 right ones?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · eleven answers, sorted by ROUGE-L" uses="error_notes,reply_checks,ref_metrics">
<script type="text/x-python" data-part="starter">
WRONG = [("v1-02", "Yes, delivery is free for orders under 40 euros."),
         ("v1-05", "Every tool has a 1-year guarantee."),
         ("v1-08", "A tool cannot be returned within 30 days of delivery."),
         ("v1-04", "The phone line is open from 7:00 to 17:00, Monday to Friday.")]
rows = []
for truth, answers in (("right", SAME_ANSWER), ("WRONG", WRONG)):
    for trace_id, reply in answers:
        refs = references_for(typed(trace_id, reply))
        rows.append((rouge_l(reply, refs), bleu(reply, refs), truth, reply))
print("ROUGE-L  BLEU")
for r, b, truth, reply in sorted(rows, reverse=True):
    print(f"{r:.2f}     {b:.2f}  {truth}  {reply}")
</script>
</py-cell>

<div slot="why">

**All four.** The wrong ones get 0.86 to 0.93, the right ones 0.00 to 0.73. "It is guaranteed for 24 months." is correct and shares no word with "Every tool has a 2-year guarantee." BLEU gives 0 to all seven right answers, because none of them has four words in a row from the reference.

You can add references: "24 months", "nine to five". It helps, and it never ends. Better: ask a smaller question. "Is `40` in the reply and `under` not?" is a [code check](#/l/11-evals/code-checks-first). "Does this reply agree with the reference on the facts?" is a question for [a judge](#/l/11-evals/llm-as-judge), and your reference makes its work easier.

</div>
</break-it>

## In real models

What we expect to last:

- **They were built for averages.** The BLEU paper says it itself: "scores on individual sentences will often vary from human judgments". It was made to compare translation systems over a whole test set.
- **They were built for small steps.** A 2006 paper on the use of BLEU lists as appropriate "tracking broad, incremental changes to a single system", and as inappropriate comparing systems that work in very different ways. In our words: fine for "did my change shift the output?", poor for "which of two very different systems is better?".
- **More references help, and make scores incomparable.** In the BLEU paper one human translator scored 0.3468 against four references and 0.2571 against two. Same translator, same text. <claim-tag kind="documented"></claim-tag>
- **The name is not the metric.** A 2018 paper found differences "as high as 1.8" between common configurations of BLEU, on its scale of 0 to 100, mostly from how the text is cut into words. A BLEU without its settings cannot be compared.

<right-now checked="2026-12-26">

**Eval tools still offer all of them, with default pass marks.** <claim-tag kind="documented"></claim-tag>

| Tool | What it lists |
|---|---|
| Promptfoo | `rouge-n` and `rouge-l`, default pass mark 0.75. `bleu`, default 0.5. `similar`, on embeddings |
| OpenAI graders | A text similarity grader with `fuzzy_match`, `bleu`, `gleu`, `meteor`, `rouge_1` to `rouge_5` and `rouge_l`. You give the pass mark |

By our formulas the recorded reply "open on Saturday" has ROUGE-L 0.79 and BLEU 0.57. Both are above those two defaults. We did not run the tools, and they may cut words in another way.

Sources: [Promptfoo: assertions](https://www.promptfoo.dev/docs/configuration/expected-outputs/) · [OpenAI: graders](https://developers.openai.com/api/docs/guides/graders)

</right-now>

<wild-card id="mercari-small-open-model"></wild-card>

**What to do with this as an engineer**

1. One right text, such as a label, an id or a number? Exact match after cleaning. Stop there.
2. A fact inside free text? A code check for that fact.
3. Many right wordings? A judge with your reference in its prompt, tested against a person.
4. Use BLEU, ROUGE and cosine as a **smoke alarm** over a whole test set: same settings, same references, last week against this week.
5. Never let them block or pass a single reply.

## Go deeper

### Where each one earns its place

| Job | Good choice | Why it works there |
|---|---|---|
| Labels, extracted fields, multiple choice, final numbers | Exact match | One right text |
| Translation or summaries, one system over time | BLEU, ROUGE | Large sets, stable style, averages |
| Did a refactor change the outputs at all? | ROUGE-L between old and new output | The old output is the reference, and different is all you ask |
| Find duplicates, group similar replies, pick which 50 to read | Embedding similarity | Being about the same thing is the question |
| Is this reply right? | None of them | Close is not right |


### One sentence, or the whole set

Average the BLEU of each reply, or add up all counts first and divide once? The paper does the second. For single replies the four shares are tiny counts, and one zero makes the whole product zero. Over a set, zeros are rare.

It is a different number, and it can rank your versions differently. The four versions of the help desk prompt had 6, 10, 5 and 5 good replies out of 12.

<py-cell id="d1-corpus" title="Exercise · BLEU over a whole set" uses="error_notes,ref_metrics">
<script type="text/x-python" data-part="starter">
def corpus_bleu(replies, references):
    share = 1.0
    for n in (1, 2, 3, 4):
        pairs = [clipped(reply, refs, n) for reply, refs in zip(replies, references)]
        share *= ____                        # all matches of the set / all n-grams of the set
    c = sum(len(words(reply)) for reply in replies)
    r = sum(closest_length(reply, refs) for reply, refs in zip(replies, references))
    return brevity(c, r) * share ** (1 / 4)

print("version  good  average of BLEUs  BLEU of the set")
for v in ("v1", "v2", "v3", "v4"):
    ts = [t for t in TRACES if t["version"] == v]
    replies, refs = [t["reply"] for t in ts], [references_for(t) for t in ts]
    good = sum(t["id"] not in OUR_NOTES for t in ts)
    average = ____                           # the mean of bleu(reply, refs) over the 12 replies
    print(f"{v:8} {good:3}   {average:.2f}              {corpus_bleu(replies, refs):.2f}")
</script>
<script type="text/x-python" data-part="solution">
def corpus_bleu(replies, references):
    share = 1.0
    for n in (1, 2, 3, 4):
        pairs = [clipped(reply, refs, n) for reply, refs in zip(replies, references)]
        share *= sum(m for m, _ in pairs) / sum(t for _, t in pairs)
    c = sum(len(words(reply)) for reply in replies)
    r = sum(closest_length(reply, refs) for reply, refs in zip(replies, references))
    return brevity(c, r) * share ** (1 / 4)

print("version  good  average of BLEUs  BLEU of the set")
for v in ("v1", "v2", "v3", "v4"):
    ts = [t for t in TRACES if t["version"] == v]
    replies, refs = [t["reply"] for t in ts], [references_for(t) for t in ts]
    good = sum(t["id"] not in OUR_NOTES for t in ts)
    average = sum(bleu(reply, rs) for reply, rs in zip(replies, refs)) / len(ts)
    print(f"{v:8} {good:3}   {average:.2f}              {corpus_bleu(replies, refs):.2f}")
</script>
<script type="text/x-python" data-part="check">
_a = ["the cat sat on the mat", "a dog"]
_b = [["the cat sat on the mat"], ["one bird"]]
try:
    _c = corpus_bleu(_a, _b)
except Exception as error:
    raise AssertionError(f"corpus_bleu raised {type(error).__name__}: {error}. pairs is a list of (matching, total). Add up each side first, then divide.") from None
assert abs(_c - (6 / 8 * 5 / 6) ** 0.25) < 1e-9, f"Two replies: 6 of 8 words match, 5 of 6 pairs, 4 of 4 triples, 3 of 3 fours. That gives 0.889. Yours: {_c:.3f}. Do not average the shares: sum of matches / sum of totals."
assert abs(average - 0.3107) < 0.001, f"The average BLEU of v4 should be 0.31. Yours: {average:.3f}. Add up bleu(reply, refs) for the 12 replies and divide by 12."
</script>
<div data-hint><code>pairs</code> holds (matching, total). Add up all first numbers and all second numbers, and divide once.</div>
<div data-hint><code>sum(m for m, _ in pairs) / sum(t for _, t in pairs)</code></div>
</py-cell>

Both put `v2` on top with 0.45 and 0.34, and it is the best. Then they part. The average puts `v3` last, at 0.30. The BLEU of the set puts it second, at 0.32. `v3` is the version that refuses honest questions. "Sorry, I can't share that." is so short that it adds few n-grams to the large sum, so seven bad replies hardly weigh. Twelve replies per version are far too few to rank anything. But "BLEU" on a slide does not say which of the two was computed.

### Test a metric like a judge

A metric is a cheap judge, so ask what you would ask [any judge](#/l/11-evals/does-the-judge-agree): does it agree with a person? One test needs no pass mark. Take one good and one bad reply at random. How often does the good one score higher? 0.5 is a coin, 1 is perfect. The name for this number is [[AUC|auc]].

<py-cell id="d2-auc" title="Exercise · does the good reply score higher?" uses="error_notes,ref_metrics">
<script type="text/x-python" data-part="starter">
def ranks_right(metric, traces, notes):
    """The share of (good, bad) pairs in which the good reply scores higher. A tie counts as half."""
    good = [metric(t["reply"], references_for(t)) for t in traces if t["id"] not in notes]
    bad = [metric(t["reply"], references_for(t)) for t in traces if t["id"] in notes]
    points = 0
    for g in good:
        for b in bad:
            points += ____
    return points / ____

for name, metric in (("BLEU", bleu), ("ROUGE-1", rouge_n), ("ROUGE-L", rouge_l)):
    print(f"{name:8} the 48: {ranks_right(metric, TRACES, OUR_NOTES):.2f}   the new 32: {ranks_right(metric, FRESH, OUR_FRESH_NOTES):.2f}")
</script>
<script type="text/x-python" data-part="solution">
def ranks_right(metric, traces, notes):
    """The share of (good, bad) pairs in which the good reply scores higher. A tie counts as half."""
    good = [metric(t["reply"], references_for(t)) for t in traces if t["id"] not in notes]
    bad = [metric(t["reply"], references_for(t)) for t in traces if t["id"] in notes]
    points = 0
    for g in good:
        for b in bad:
            points += 1 if g > b else 0.5 if g == b else 0
    return points / (len(good) * len(bad))

for name, metric in (("BLEU", bleu), ("ROUGE-1", rouge_n), ("ROUGE-L", rouge_l)):
    print(f"{name:8} the 48: {ranks_right(metric, TRACES, OUR_NOTES):.2f}   the new 32: {ranks_right(metric, FRESH, OUR_FRESH_NOTES):.2f}")
</script>
<script type="text/x-python" data-part="check">
_ts = [{"id": f"x-{k}", "reply": r} for k, r in (("01", "aaa"), ("02", "a"), ("03", "aa"), ("04", "a"))]
_long = lambda reply, refs: len(reply)
try:
    _s, _tie = ranks_right(_long, _ts, {"x-03": "", "x-04": ""}), ranks_right(lambda a, b: 1, _ts, {"x-03": "", "x-04": ""})
except Exception as error:
    raise AssertionError(f"ranks_right raised {type(error).__name__}: {error}. Points for one pair: 1, 0.5 or 0. Then divide by the number of pairs.") from None
assert _tie == 0.5, f"A metric that gives everything the same score knows nothing, so it should get 0.5. Yours: {_tie}. A tie is half a point, and you divide by len(good) * len(bad)."
assert _s == 0.625, f"Good scores 3 and 1, bad scores 2 and 1: the four pairs give 1, 1, 0 and 0.5, together 2.5 of 4 = 0.625. Yours: {_s}"
</script>
<div data-hint><code>1 if g > b else 0.5 if g == b else 0</code></div>
<div data-hint>The number of pairs is <code>len(good) * len(bad)</code>.</div>
</py-cell>

ROUGE-L falls from 0.99 to 0.86, BLEU from 0.91 to 0.77. ROUGE-1 goes the other way, 0.76 to 0.87: it is pure recall, so a long reply that contains the reference and an invention gets full marks, and the first batch had more of those. The best metric on one batch need not be the best on the next.

### What an embedding score hides

- **There is no ready pass mark.** In Step 4 an opposite got 0.73 and a paraphrase 0.72. A mark of 0.8 copied from a blog means nothing for your model and your texts.
- **Long text is cut.** This model's card says: "By default, input text longer than 256 word pieces is truncated." A mistake on page two cannot lower the score.
- **One digit may hardly move it.** "2-year" or "1-year" changes the meaning. We did not record that pair. Load the model in Play and test it.

### Common mistakes, and how to notice them

| Symptom | Usual cause | What to do |
|---|---|---|
| ROUGE goes up, users complain more | Replies became more like the references, with small wrong facts | Read the ten highest-scoring failures |
| A better model scores lower | It writes differently from your references | Check with a judge or a person, then start a new baseline for this model |
| BLEU is 0 for good short replies | No four words in a row match | Do not use BLEU on short text. Padding zero counts (“smoothing”) hides the zero and does not repair the metric |
| Exact match falls after a model change | "**40 euros**" with formatting, or a full sentence round the label | Clean the reply or ask for a fixed format |

### In production

- **Report the setting.** "ROUGE-L, both sides balanced, lower case, word endings kept, one reference, our script v3" is a result. "ROUGE 0.71" is a rumour.
- **Do not optimise against them.** A prompt tuned until ROUGE rises learns to sound like your references. The 2006 paper: a better BLEU is "neither necessary nor sufficient" for a better translation.
- **References rot.** The guarantee changes to 3 years, and every right reply starts to fail. Version the references with the facts they come from, as in [golden datasets](#/l/11-evals/golden-datasets).

### Harder exercises

1. Write a metric that first requires every number and weekday of the reference to be in the reply, then uses ROUGE-L. Run it on the 32. What new mistake does it make?
2. Take ten outputs of a feature you own, before and after a change. Sort by ROUGE-L between old and new, and read the lowest three.

### Interview questions

**"What is the difference between BLEU and ROUGE?"**
Both count shared word sequences. BLEU divides by the reply, so it is precision, with a penalty for short replies. ROUGE-N divides by the reference, so it is recall. ROUGE-L uses the longest common subsequence and usually balances both sides. BLEU comes from translation, ROUGE from summaries.

**"Why not use embedding similarity to check answers?"**
It measures whether two texts are about the same thing. A sentence and its opposite are about the same thing. In our test "I hate this movie" was closer to "I love this movie" than "This film is wonderful" was. I use it to group and to find, and not to decide right or wrong.

**"Our ROUGE-L rose from 0.61 to 0.66. Ship it?"**
Not on that. I ask for the number of examples and whether settings and references are the same. Then I read examples that changed most, and I check the facts with code checks or a tested judge. The rise tells me that the text moved closer to the references.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

"The phone line is open on Saturday from 9:00 to 17:00" is wrong and gets ROUGE-L 0.79. Why?

<div slot="answer">

ROUGE-L counts the words that both texts have in the same order. The reply copies 11 words of the reference and differs in the one that carries the answer. The metric does not know which word matters.

</div>
</recall-q>
<recall-q id="r2">

What do clipping and the brevity penalty prevent in BLEU?

<div slot="answer">

Clipping stops a reply from being paid many times for one word: "the" seven times counts 2 of 7. The brevity penalty stops a reply of one safe word from being perfect: a reply shorter than the reference is multiplied by e^(1 − r/c).

</div>
</recall-q>
<recall-q id="r3">

A pass mark agreed with people on 46 of 48 replies, then let 4 wrong ones of 13 through. What changed, and what are these metrics still good for?

<div slot="answer">

The first bad replies were far from the reference: refusals and inventions. The new ones were one word away. The metrics are good for averages over a whole set with fixed settings, and for finding which outputs to read. They are not a pass mark for one reply.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="papineni-bleu-2002,lin-rouge-2004,callison-burch-bleu-2006,post-sacrebleu-2018,google-rouge-python,openai-graders-docs,promptfoo-assertions"></res-list>
