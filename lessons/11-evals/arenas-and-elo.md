---
id: 11-evals/arenas-and-elo
title: Arenas and Elo
build: A small arena leaderboard from pairwise votes. A formula that turns a rating gap into a win rate, Elo ratings that move after each vote, one fit over all votes at once, and a rank with an honest spread.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["reading-a-benchmark-claim"]
widget: arenas-and-elo
sources:
  - Chiang et al., Chatbot Arena | https://arxiv.org/abs/2403.04132 | 2024-03-07
  - Arena, Text leaderboard | https://arena.ai/leaderboard/text | page dated 2026-12-24
  - Arena, Ranking Method | https://arena.ai/blog/ranking-method | 2025-11-14, updated 2026-02-28
  - Arena, Leaderboard Policy | https://arena.ai/blog/policy | updated 2026-09-01
  - Arena, Does Style Matter? | https://arena.ai/blog/style-control | opened 2026-12-26
  - LMSYS, New models and Elo system update | https://www.lmsys.org/blog/2023-12-07-leaderboard | 2023-12-07
  - Arena-Rank, source of the Bradley-Terry model | https://github.com/lmarena/arena-rank/blob/main/arena_rank/models/bradley_terry.py | opened 2026-12-26
  - Singh et al., The Leaderboard Illusion | https://arxiv.org/abs/2504.20879 | 2025-04-29
  - Huang et al., Dropping Just a Handful of Preferences | https://arxiv.org/abs/2508.11847 | 2025-08-16, revised 2026-07-09
---

"Our model is number 1 on the arena." You will read that sentence in release posts, and somebody will ask you to switch models because of it. An [[arena]] has no answer key. A person types a question, two hidden models answer, and the person picks the better answer. Millions of such picks become one number per model. In this lesson you build that number, and then you find out what it cannot say.

### What runs on this page

- **Every vote is invented.** Ash, Birch, Cedar and Elm are made-up models. We wrote 24 votes by hand and simulate the rest from strengths that we choose. That way you can compare a ranking with the truth, which a real arena never can.
- **The arithmetic is real.** Your code computes every rating.
- **We ran no arena and no model.** What we say about the public arena comes from its own pages and from papers, with a date.

## Predict

On 26 December 2026 we read the text leaderboard of Arena (arena.ai), a page dated 24 December. The first model had a score of 1552 and the second 1529.

<predict-q id="p-gap" kind="number" answer="53" tolerance="2">

Those two models meet in 100 battles. About how many does the leader win?

<div slot="reveal">

**About 53.** The gap is 23 points. On the scale that Arena uses, that means an expected share of 0.533. The leader loses 47 of the 100. "Number 1" sounds like a champion, and here it is a coin with a slight bend. You build the formula in step 1.

</div>
</predict-q>

## Play

The box starts with our 24 votes. Three things to try:

1. Press **backwards**. The votes are the same, only read in the opposite order. Who leads now? Which circles did not move?
2. Go back to **as cast** and set K to 64, then to 8. When do the votes at the end count for more?
3. Let Elm beat Ash (pick **Elm** and **Ash**, then **Elm wins**). Then let Ash beat Elm. Which win pays more points?

<vote-ring id="ring"></vote-ring>

The player follows the last vote in the box. It stops to ask you twice.

<flow-player flow="one-vote" input-from="#ring" title="What one vote does to two ratings"></flow-player>

## The idea

A [[rating|elo-rating]] is a number per model, and only the gap between two ratings means anything. The gap predicts how often one model beats the other. So do not divide one rating by another: 1552 against 1529 does not mean "1.5% better". This is **Elo**, the system that ranks chess players.

<figure class="hand-note">
<svg viewBox="0 0 460 210" role="img" aria-label="Rating gap to win share. Gap 0 gives 50 percent, gap 100 gives 64 percent, gap 200 gives 76 percent, gap 400 gives 91 percent. 400 points are odds of ten to one.">
  <text x="12" y="30" font-size="19">gap in points</text>
  <text x="190" y="30" font-size="19">the better one wins</text>
  <text x="40" y="66" font-size="20">0</text><text x="220" y="66" font-size="20">50%</text>
  <text x="40" y="96" font-size="20">100</text><text x="220" y="96" font-size="20">64%</text>
  <text x="40" y="126" font-size="20">200</text><text x="220" y="126" font-size="20">76%</text>
  <text x="40" y="156" font-size="20">400</text><text x="220" y="156" font-size="20">91%</text>
  <path class="ink" d="M110 60 L196 60 M188 54 L198 60 L188 66 M110 90 L196 90 M188 84 L198 90 L188 96 M110 120 L196 120 M188 114 L198 120 L188 126 M110 150 L196 150 M188 144 L198 150 L188 156"/>
  <path class="ink hl" d="M216 162 Q244 168 272 161"/>
  <text x="290" y="156" font-size="16" class="soft">odds of 10 to 1</text>
  <text x="12" y="194" font-size="17">add 500 to everybody: nothing changes</text>
</svg>
</figure>

After a battle, compare what happened with what the gap predicted. The difference is the **surprise**. A win counts as 1, a tie as 0.5, a loss as 0.

- The winner takes `K × surprise` points from the loser. **K** sets the size of a step. We use 32.
- A favourite that wins is no surprise and earns little. An outsider that wins earns a lot.

<predict-q id="p-upset" kind="number" answer="24" tolerance="1">

A model rated 1000 beats one rated 1200. The gap of 200 gave the outsider an expected share of 0.24. With K = 32, how many points does it take? (Whole number.)

<div slot="reveal">

**24.** The surprise is 1 − 0.24 = 0.76, and 32 × 0.76 = 24.3. Had the favourite won, it would have taken 32 × 0.24 = 7.7.

</div>
</predict-q>

You know this shape. It is a moving average: old evidence fades and new evidence moves the number. That is right for a chess player, who improves. It is wrong for a model whose weights are fixed. The last vote says no more about it than the first.

So arenas for models do something else. They look for one set of ratings that explains *all* the votes at once, so that no surprise is left over in total. This is the [[Bradley-Terry model|bradley-terry]]. Same scale, same meaning of a gap, no order.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 200" role="img" aria-label="Elo reads votes one by one, so the order matters. Bradley-Terry reads all votes at once, so the order does not matter.">
  <text x="12" y="30" font-size="20">Elo</text>
  <text x="12" y="58" font-size="17">vote, move, vote, move …</text>
  <text x="12" y="82" font-size="16" class="soft">the order matters</text>
  <text x="12" y="126" font-size="20">all at once</text>
  <text x="12" y="154" font-size="17">which ratings fit all votes?</text>
  <path class="ink hl" d="M10 161 Q110 168 206 160"/>
  <text x="12" y="184" font-size="16" class="soft">the order does not</text>
</svg>
</figure>

## Code along

Four steps. Replace each `____` and press **Run**. Supplied: `VOTES`, our 24 votes. Each is `(left, right, score)`, where `score` is the left model's result: 1, 0.5 or 0.

### Step 1: from a gap to a win rate

400 points mean odds of 10 to 1. So the odds against the first model are `10 ** (gap / 400)`, where the gap is how far the *other* model is ahead. Its share of wins is 1 ÷ (1 + those odds).

<py-cell id="s1-expected" title="Step 1 · what a gap predicts" uses="arena_votes">
<script type="text/x-python" data-part="starter">
def expected(ra, rb):
    """The share of battles that the model rated ra should win against the one rated rb."""
    return 1 / (1 + 10 ** (____ / 400))      # how far is the OTHER model ahead?

print(f"1552 against 1529: {expected(1552, 1529):.3f}")
for gap in (0, 100, 200, 400):
    print(f"ahead by {gap:3}: {expected(1000 + gap, 1000):.2f}")
</script>
<script type="text/x-python" data-part="solution">
def expected(ra, rb):
    """The share of battles that the model rated ra should win against the one rated rb."""
    return 1 / (1 + 10 ** ((rb - ra) / 400))      # how far is the OTHER model ahead?

print(f"1552 against 1529: {expected(1552, 1529):.3f}")
for gap in (0, 100, 200, 400):
    print(f"ahead by {gap:3}: {expected(1000 + gap, 1000):.2f}")
</script>
<script type="text/x-python" data-part="check">
assert abs(expected(1000, 1000) - 0.5) < 1e-9, f"Equal ratings must give 0.5. Yours gives {expected(1000, 1000):.3f}. Use the difference of the two ratings, not one of them."
assert expected(1200, 1000) > 0.5, f"The model rated 1200 is the better one, so its share must be over 0.5. Yours gives {expected(1200, 1000):.2f}. The gap is the wrong way round: how far is the other model ahead? rb - ra."
assert abs(expected(1200, 1000) - 0.7597) < 0.001, f"200 points ahead should give 0.76. Yours gives {expected(1200, 1000):.3f}. The power is (rb - ra) / 400. Mind the brackets."
assert abs(expected(1000, 1400) - 1 / 11) < 1e-9, "400 points behind means odds of 10 to 1 against: a share of 1/11."
</script>
<div data-hint>For the model rated <code>ra</code>, the other one is ahead by <code>rb - ra</code>. The number is negative when the first model is better.</div>
<div data-hint>Put the difference in brackets: <code>((rb - ra) / 400)</code>. An OverflowError means they are missing.</div>
</py-cell>

23 points give 0.533. A gap of 100 gives 0.64: the "clearly better" model still loses more than one battle in three.

### Step 2: move after every vote

<py-cell id="s2-elo" title="Step 2 · Elo, vote by vote" uses="arena_votes" needs="s1-expected">
<script type="text/x-python" data-part="starter">
def run_elo(votes, k=32):
    ratings = {name: 1000.0 for name in models_in(votes)}
    for a, b, score in votes:
        surprise = ____                      # what happened, minus what the ratings predicted for a
        ratings[a] += k * surprise
        ratings[b] ____                      # points only change hands
    return ratings

print("as cast");   show(run_elo(VOTES))
print("backwards"); show(run_elo(VOTES[::-1]))
</script>
<script type="text/x-python" data-part="solution">
def run_elo(votes, k=32):
    ratings = {name: 1000.0 for name in models_in(votes)}
    for a, b, score in votes:
        surprise = score - expected(ratings[a], ratings[b])    # what happened, minus what the ratings predicted for a
        ratings[a] += k * surprise
        ratings[b] -= k * surprise                             # points only change hands
    return ratings

print("as cast");   show(run_elo(VOTES))
print("backwards"); show(run_elo(VOTES[::-1]))
</script>
<script type="text/x-python" data-part="check">
_one = run_elo([("Ash", "Elm", 1.0)])
assert _one["Ash"] > 1000, f"Ash won its only battle, so its rating must rise. Yours is {_one['Ash']:.0f}. The surprise is score minus the expected share, in that order."
assert abs(_one["Ash"] - 1016) < 1e-6, f"Two equal models, one win, K = 32: the winner gains 32 × (1 − 0.5) = 16. Yours has {_one['Ash']:.1f}. Did you subtract expected(ratings[a], ratings[b])?"
assert abs(_one["Elm"] - 984) < 1e-6, f"Elm must lose the 16 points that Ash gained. Yours has {_one['Elm']:.1f}. Use ratings[b] -= k * surprise."
_r = run_elo(VOTES)
assert abs(sum(_r.values()) - 4000) < 1e-6, f"Points only change hands, so four ratings must still add up to 4000. Yours add up to {sum(_r.values()):.1f}."
assert round(_r["Birch"]) == 1057 and round(_r["Ash"]) == 1037, f"As cast, Birch should have 1057 and Ash 1037. Yours: {_r}. The expected share must come from the current ratings, not from 1000."
</script>
<div data-hint>What happened is <code>score</code>. What was predicted is <code>expected(ratings[a], ratings[b])</code>.</div>
<div data-hint>The second gap takes away what the first model gained: <code>ratings[b] -= k * surprise</code>.</div>
</py-cell>

Same 24 votes, two winners. As cast, Birch leads with 1057 to Ash's 1037. Backwards, Ash leads with 1078 to 1013. We arranged the votes to make this happen: Birch wins late. If models do not change, a leaderboard must not depend on that.

### Step 3: all votes at once

Keep the ratings still, add up the surprises of *all* the votes, and only then move. Repeat until nothing is left to correct.

<py-cell id="s3-fit" title="Step 3 · one fit for all votes" uses="arena_votes" needs="s1-expected">
<script type="text/x-python" data-part="starter">
def fit_all(votes, rounds=300):
    names = models_in(votes)
    ratings = {name: 1000.0 for name in names}
    battles = {name: sum(name in (a, b) for a, b, _ in votes) for name in names}
    for _ in range(rounds):
        left_over = {name: 0.0 for name in names}
        for a, b, score in votes:
            surprise = score - expected(ratings[a], ratings[b])
            ____                                   # add it up for a. Do not touch ratings yet
            ____                                   # and the opposite for b
        for name in names:
            ratings[name] += 700 * left_over[name] / battles[name]     # 700 is a safe step on this scale
    return ratings

print("as cast");   show(fit_all(VOTES))
print("backwards"); show(fit_all(VOTES[::-1]))
</script>
<script type="text/x-python" data-part="solution">
def fit_all(votes, rounds=300):
    names = models_in(votes)
    ratings = {name: 1000.0 for name in names}
    battles = {name: sum(name in (a, b) for a, b, _ in votes) for name in names}
    for _ in range(rounds):
        left_over = {name: 0.0 for name in names}
        for a, b, score in votes:
            surprise = score - expected(ratings[a], ratings[b])
            left_over[a] += surprise               # add it up for a. Do not touch ratings yet
            left_over[b] -= surprise               # and the opposite for b
        for name in names:
            ratings[name] += 700 * left_over[name] / battles[name]     # 700 is a safe step on this scale
    return ratings

print("as cast");   show(fit_all(VOTES))
print("backwards"); show(fit_all(VOTES[::-1]))
</script>
<script type="text/x-python" data-part="check">
_f, _b = fit_all(VOTES), fit_all(VOTES[::-1])
assert max(abs(_f[n] - _b[n]) for n in _f) < 0.01, f"The two orders give different ratings: {_f} and {_b}. Inside the loop over votes, add to left_over, not to ratings. The ratings must stay still until every vote is counted."
assert _f["Ash"] > _f["Elm"], f"Ash won most of its battles and Elm lost most, but yours has {_f}. Add the surprise to left_over[a] and subtract it from left_over[b]."
assert abs(sum(_f.values()) - 4000) < 1, f"What one model gains the other loses, so the sum should stay 4000. Yours is {sum(_f.values()):.0f}. Did you subtract for b?"
assert abs(_f["Ash"] - 1121.3) < 0.5 and abs(_f["Birch"] - 1071.3) < 0.5, f"Expected about 1121 for Ash and 1071 for Birch. Yours: {_f}."
</script>
<div data-hint>Two lines with <code>+=</code> and <code>-=</code>, both on <code>left_over</code>. An OverflowError means the ratings run away: b needs the opposite sign.</div>
<div data-hint><code>left_over[a] += surprise</code> and <code>left_over[b] -= surprise</code>.</div>
</py-cell>

Ash 1121, Birch 1071, in any order. Ash won 8 of its 12 battles and tied one. Birch won 7 and tied one. The gap of 50 points rests on that single win.

### Step 4: a rank with its spread

So how sure is a rank? Next to each score, Arena publishes a [[confidence interval|confidence-interval]]: a range that the true value plausibly lies in. The [lesson on sample size](#/l/11-evals/sample-size-and-confidence) builds one. From those ranges Arena computes a [[rank spread|rank-spread]]:

- **best rank** = 1 + the number of models whose low end is above my high end. They are surely ahead of me.
- **worst rank** = 1 + the number of models whose high end is above my low end. They may be ahead of me.

<figure class="hand-note">
<svg viewBox="0 0 440 160" role="img" aria-label="Three ranges on one scale. A lies wholly above C. B overlaps C. So C is at best 2nd and at worst 3rd.">
  <text x="12" y="38" font-size="20">A</text><path class="ink" d="M250 32 L350 32 M250 25 L250 39 M350 25 L350 39"/>
  <text x="12" y="76" font-size="20">B</text><path class="ink" d="M150 70 L250 70 M150 63 L150 77 M250 63 L250 77"/>
  <text x="12" y="114" font-size="20">C, me</text><path class="ink hl" d="M90 108 L190 108 M90 101 L90 115 M190 101 L190 115"/>
  <text x="364" y="38" font-size="16" class="soft">surely</text>
  <text x="264" y="76" font-size="16" class="soft">maybe</text>
  <text x="12" y="148" font-size="18">best rank 2, worst rank 3</text>
</svg>
</figure>

Supplied: `simulate(TRUTH, 1200)` makes 1,200 votes between six invented models whose true strengths we chose, and `ranges` finds each range by redrawing the votes 200 times.

<py-cell id="s4-spread" title="Step 4 · best rank, worst rank" uses="arena_votes">
<script type="text/x-python" data-part="starter">
def rank_spread(ranges):
    spread = {}
    for me, (low, high) in ranges.items():
        others = [r for name, r in ranges.items() if name != me]        # each r is (low, high)
        best = 1 + sum(____ for r in others)        # surely ahead of me
        worst = 1 + sum(____ for r in others)       # possibly ahead of me
        spread[me] = (best, worst)
    return spread

votes = simulate(TRUTH, 1200)
scores, limits = fit(votes), ranges(votes)
spread = rank_spread(limits)
for place, name in enumerate(sorted(scores, key=scores.get, reverse=True), 1):
    print(f"{place}. {name:6} {scores[name]:5.0f}  range {limits[name]}  rank {spread[name]}  truth {TRUTH[name]}")
</script>
<script type="text/x-python" data-part="solution">
def rank_spread(ranges):
    spread = {}
    for me, (low, high) in ranges.items():
        others = [r for name, r in ranges.items() if name != me]        # each r is (low, high)
        best = 1 + sum(r[0] > high for r in others)        # surely ahead of me
        worst = 1 + sum(r[1] > low for r in others)        # possibly ahead of me
        spread[me] = (best, worst)
    return spread

votes = simulate(TRUTH, 1200)
scores, limits = fit(votes), ranges(votes)
spread = rank_spread(limits)
for place, name in enumerate(sorted(scores, key=scores.get, reverse=True), 1):
    print(f"{place}. {name:6} {scores[name]:5.0f}  range {limits[name]}  rank {spread[name]}  truth {TRUTH[name]}")
</script>
<script type="text/x-python" data-part="check">
_t = {"A": (1100, 1120), "B": (1050, 1090), "C": (1040, 1080), "D": (1000, 1030)}
_s = rank_spread(_t)
assert _s["A"] == (1, 1), f"A's low end, 1100, is above every other high end, so A is 1 to 1. Yours is {_s['A']}."
assert _s["D"] == (4, 4), f"All three others are surely ahead of D, so D is 4 to 4. Yours is {_s['D']}. For best, compare their LOW end with my HIGH end: r[0] > high."
assert _s["B"] == (2, 3), f"A is surely ahead of B. C's high end (1080) is above B's low end (1050), so C may be ahead: B is 2 to 3. Yours is {_s['B']}. For worst, compare their HIGH end with my LOW end: r[1] > low."
assert _s["C"] == (2, 3), f"B's range overlaps C's, so B is only possibly ahead: C is 2 to 3. Yours is {_s['C']}."
</script>
<div data-hint>A model is surely ahead when even its low end beats my high end: <code>r[0] &gt; high</code>.</div>
<div data-hint>It may be ahead when its high end beats my low end: <code>r[1] &gt; low</code>.</div>
</py-cell>

The board says Birch 1057, Ash 1044. The truth, which we set, is Ash 1060, Birch 1050. **The raw number 1 is the wrong model**, after 1,200 votes. The spread is honest about it: both are "1 to 3". Cedar is "1 to 6", which means: we do not know.

## Break it

<break-it id="b1">

**Experiment 1: enter ten times.** You have one model, truly worth 1000. You enter it in the arena under ten secret names. Each gets 1,000 votes. Then you publish the best of the ten scores and withdraw the rest.

<predict-q id="b1-p" kind="choice">

What is the published score, on average?

- 1000: it is the same model ten times
- <span data-correct>About 1017</span>
- About 1170

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · publish the best of N" uses="arena_votes">
<script type="text/x-python" data-part="starter">
for battles in (300, 1000, 3000):
    line = [f"{best_of(variants, battles):6.0f}" for variants in (1, 2, 5, 10)]
    print(f"{battles:5} votes each   best of 1, 2, 5, 10: {' '.join(line)}")
</script>
</py-cell>

<div slot="why">

**About 1017.** Each score is the truth plus luck. Take the best of ten and you pick the luck. With 300 votes each it is 1031. More votes shrink the effect, to 1010 at 3,000.

Nothing in the ten scores is false. The lie is in what you leave out. The lesson on [prompt optimisation](#/l/8-building/prompt-optimisation) meets the same [[selection bias|selection-bias]] when it picks the best of many prompts.

It was tried on the real arena. The authors of "The Leaderboard Illusion" entered two identical copies of one model in March 2025. The copies got 1052 and 1069, and four other models stood between them.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: voters who like long answers.** Dune is truly fourth of six, at 990. Its answers are four times as long as the others'. Suppose every doubling of length is worth 60 points to a voter. You collect 2,400 votes.

<predict-q id="b2-p" kind="choice">

What does the leaderboard say about Dune?

- Fourth, with a wide spread
- First, with a wide spread that includes 4
- <span data-correct>First, with a spread of 1 to 1</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a taste for length" uses="arena_votes">
<script type="text/x-python" data-part="starter">
long_votes = simulate_lengths(TRUTH, LENGTH, taste=60, n=2400, seed=1)     # (left, right, score, longer)
plain = [vote[:3] for vote in long_votes]                                  # a leaderboard that ignores length
scores, limits = fit(plain), ranges(plain)
spread = rank_spread(limits)
for place, name in enumerate(sorted(scores, key=scores.get, reverse=True), 1):
    print(f"{place}. {name:6} {scores[name]:5.0f}  range {limits[name]}  rank {spread[name]}  truth {TRUTH[name]}")
</script>
</py-cell>

<div slot="why">

**First, 1 to 1.** Dune scores 1092, with a range of 1072 to 1115. Its true strength, 990, is far outside. A range measures the luck of the draw. It knows nothing about a taste that every voter shares, and more votes make the wrong answer *more* certain.

The votes are not wrong either. These people did prefer Dune's answers. The mistake is to read "preferred" as "more correct". In Go deeper you take the taste out again.

</div>
</break-it>

## In real models

<right-now checked="2026-12-26">

**The text leaderboard of Arena, page dated 24 December 2026.** It showed 436 models and 9,587,327 votes.

| Rank | Model | Score |
|---|---|---|
| 1 | GPT-6.3 Astra (Max) | 1552 |
| 2 | Gemini 4 Carbon (High) | 1529 |
| 3 | Gemini 4 Argon (High) | 1523 |
| 4 | Gemini 4 Neon (xHigh) | 1518 |
| 5 | Muse Wonder (Max) | 1515 |

The page gave the first model a rank range of 1 to 1. We read the page through a text extractor that did not return the ranges of the others, so look them up before you quote a rank. The same table lists a cost per task.

Source: [Arena: text leaderboard](https://arena.ai/leaderboard/text)

</right-now>

**How the real one works.** <claim-tag kind="documented"></claim-tag>

- **It is not Elo any more.** Arena began with Elo and moved to Bradley-Terry in December 2023. The reason is step 3: "game order does not matter". People still say "arena Elo". Its open code uses your scale: 400 points, base 10, starting from 1000.
- **Rank spread** came in November 2025. Before that only the best possible rank was shown, which "naturally assigned high ranks to models whose scores have high uncertainty", such as new ones.
- **A model is listed after at least 1,000 votes**, "typically more".
- **Providers may test in secret.** The policy, updated in September 2026: "Model providers are allowed to test multiple variants of their models before making them public, subject to our system's constraints." A score won before release is marked preliminary until enough new votes arrive. So Experiment 1 is still a fair question to ask about any first-day score. The "Leaderboard Illusion" authors counted 27 private variants from Meta in the lead-up to Llama 4.
- **Style counts.** In August 2024 the arena measured the effect of length and formatting on votes. It found that length was the strongest of the style factors, and that rankings changed when it was controlled for.
- **Who votes?** The 2024 paper expected "LLM hobbyists and researchers". It also checked the crowd against experts, who agreed with it in 72% to 83% of cases. Two experts agreed with each other in 79% to 90%.

**What to read out of an arena rank**

| It can tell you | It cannot tell you |
|---|---|
| Which of two answers these voters prefer, on the questions they typed | Whether the answer was correct. A voter may not notice |
| That a gap of 100 points, with narrow ranges, is a real preference | That number 1 beats number 3 on your task |
| Which three or four models to try first | Cost, speed, tool use, long documents, your language |

**What to do with this as an engineer**

1. Turn the gap into a win rate before you react. 23 points is 53 to 47.
2. Ask for the rank spread and the number of votes.
3. Use the board to make a short list. Decide with [your own examples](#/l/11-evals/golden-datasets): to learn which model answers your support messages better, run both on the same messages and grade both.
4. Between two versions of your own system, do not build an arena. Grade both on the same examples, as in [comparing two versions](#/l/11-evals/comparing-two-versions).

## Go deeper

### Why this formula

Give each model a strength *s*, a positive number. Assume that A beats B with chance `s_A / (s_A + s_B)`. If A is ten times as strong, it wins 10 of 11. That is the whole Bradley-Terry assumption.

Strengths multiply, and people prefer to add. So take a logarithm: rating = 400 × log₁₀(s). Put that back into the formula and you get step 1. The 400 and the 10 are conventions. A different scale would give other numbers and the same win rates.

Step 3 has a meaning too. "No surprise left over" says: for every model, the wins predicted by the ratings equal the wins it really had. The ratings that do this are also those under which the observed votes are most likely. This is called *maximum likelihood*, and with these numbers it is [[logistic regression|logistic-regression]]: one input per model, +1 for the left one and −1 for the right one. A library fits it in one line.

One case has no answer. If a model wins every battle, its best rating is infinite. Step 3 would climb for ever. Press **Undo the last vote** in the Play box until the hollow circles vanish: from then on some model has never taken a point from the others, or never lost one. Real systems add a small pull to the middle, or wait for more votes.

### How many votes for a gap?

For a model that wins about half of its *n* battles, the win rate has a [[standard error|standard-error]] of `0.5 / √n`. Near 50%, one point of win rate is worth about 7 rating points. Put together, the standard error of a rating is about `347 / √n` points, where 347 is 800 ÷ ln 10. The 95% range is 1.96 times that on each side.

With 1,000 votes that gives ±21.5 points. The two identical copies from Experiment 1 had published ranges of about ±21.

To separate *two* models, both errors count, which multiplies the margin by √2.

<py-cell id="d1-votes" title="Exercise · votes to separate two models">
<script type="text/x-python" data-part="starter">
from math import ceil, sqrt

def margin(n):
    """Half of the 95% range of ONE rating after n votes, for a model that wins about half."""
    return 1.96 * 347 / ____

def votes_needed(gap):
    """Votes per model until the margin of the DIFFERENCE between two ratings is as small as the gap."""
    return ceil((1.96 * 347 * ____ / gap) ** 2)

print(f"1,000 votes: ± {margin(1000):.1f} points")
for gap in (100, 50, 23, 5):
    print(f"gap {gap:3}: about {votes_needed(gap):6,} votes per model")
</script>
<script type="text/x-python" data-part="solution">
from math import ceil, sqrt

def margin(n):
    """Half of the 95% range of ONE rating after n votes, for a model that wins about half."""
    return 1.96 * 347 / sqrt(n)

def votes_needed(gap):
    """Votes per model until the margin of the DIFFERENCE between two ratings is as small as the gap."""
    return ceil((1.96 * 347 * sqrt(2) / gap) ** 2)

print(f"1,000 votes: ± {margin(1000):.1f} points")
for gap in (100, 50, 23, 5):
    print(f"gap {gap:3}: about {votes_needed(gap):6,} votes per model")
</script>
<script type="text/x-python" data-part="check">
assert abs(margin(1000) - 21.5) < 0.1, f"With 1,000 votes the margin is 1.96 × 347 ÷ √1000 = 21.5. Yours is {margin(1000):.2f}. Divide by the square root of n."
assert abs(margin(4000) - margin(1000) / 2) < 1e-6, "Four times the votes should halve the margin. That is what a square root does."
assert votes_needed(23) != ceil((1.96 * 347 / 23) ** 2), "That is the number for one rating. A difference holds the luck of two ratings: multiply by √2."
assert votes_needed(23) == ceil((1.96 * 347 * sqrt(2) / 23) ** 2), f"For a gap of 23 the answer is about 1,749 votes per model. Yours is {votes_needed(23):,}. The gap in the code is sqrt(2)."
</script>
<div data-hint>The margin shrinks with the square root of the number of votes: <code>sqrt(n)</code>.</div>
<div data-hint>Two independent errors of the same size add up to √2 times one of them: <code>sqrt(2)</code>.</div>
</py-cell>

A gap of 100 takes 93 votes per model. The 23 points of the Predict question take about 1,749, and a gap of 5 about 37,006. Halving the gap costs four times the votes. This assumes independent votes, so the true need is higher when a few people vote often.

At the top, single votes can matter. A 2025 paper searched for the smallest set of votes whose removal changes the leader. On one public arena dataset it was two votes, 0.003% of the data. That is a worst case, found by looking for it. It still says how little stood between first and second.

### Take the taste out

If you can measure the taste, you can fit it. Give length its own rating: "points per doubling". Then ask which ratings *and* which taste leave no surprise. Arena calls this **style control**.

`fit_with_length` is supplied, apart from the prediction. In each vote `longer` counts doublings: 1 means the left answer is twice as long, −2 that it is a quarter as long.

<py-cell id="d2-style" title="Exercise · control for length" uses="arena_votes">
<script type="text/x-python" data-part="starter">
def predict_vote(ratings, per_doubling, a, b, longer):
    """The expected share for a, when voters give per_doubling points for each doubling of length."""
    return expected(____, ratings[b])            # a's rating, plus what its length is worth here

def fit_style(votes, rounds=60):
    names = models_in(v[:3] for v in votes)
    ratings, per_doubling = {n: 1000.0 for n in names}, 0.0
    battles = {n: sum(n in v[:2] for v in votes) for n in names}
    size = sum(v[3] ** 2 for v in votes)
    for _ in range(rounds):
        left_over, for_length = {n: 0.0 for n in names}, 0.0
        for a, b, score, longer in votes:
            surprise = score - predict_vote(ratings, per_doubling, a, b, longer)
            left_over[a] += surprise
            left_over[b] -= surprise
            for_length += ____                   # a surprise counts for length as far as the lengths differ
        for n in names:
            ratings[n] += 700 * left_over[n] / battles[n]
        per_doubling += 700 * for_length / size
    return ratings, per_doubling

long_votes = simulate_lengths(TRUTH, LENGTH, taste=60, n=2400, seed=1)
ratings, taste = fit_style(long_votes)
show(ratings, extra={n: f"truth {TRUTH[n]}" for n in TRUTH})
print(f"points per doubling of length: {taste:.0f}   (we set 60)")
</script>
<script type="text/x-python" data-part="solution">
def predict_vote(ratings, per_doubling, a, b, longer):
    """The expected share for a, when voters give per_doubling points for each doubling of length."""
    return expected(ratings[a] + per_doubling * longer, ratings[b])     # a's rating, plus what its length is worth here

def fit_style(votes, rounds=60):
    names = models_in(v[:3] for v in votes)
    ratings, per_doubling = {n: 1000.0 for n in names}, 0.0
    battles = {n: sum(n in v[:2] for v in votes) for n in names}
    size = sum(v[3] ** 2 for v in votes)
    for _ in range(rounds):
        left_over, for_length = {n: 0.0 for n in names}, 0.0
        for a, b, score, longer in votes:
            surprise = score - predict_vote(ratings, per_doubling, a, b, longer)
            left_over[a] += surprise
            left_over[b] -= surprise
            for_length += surprise * longer      # a surprise counts for length as far as the lengths differ
        for n in names:
            ratings[n] += 700 * left_over[n] / battles[n]
        per_doubling += 700 * for_length / size
    return ratings, per_doubling

long_votes = simulate_lengths(TRUTH, LENGTH, taste=60, n=2400, seed=1)
ratings, taste = fit_style(long_votes)
show(ratings, extra={n: f"truth {TRUTH[n]}" for n in TRUTH})
print(f"points per doubling of length: {taste:.0f}   (we set 60)")
</script>
<script type="text/x-python" data-part="check">
_r = {"A": 1000.0, "B": 1000.0}
assert predict_vote(_r, 60, "A", "B", 1) > 0.5, f"The ratings are equal and A's answer is twice as long, so A should be the favourite. Yours gives {predict_vote(_r, 60, 'A', 'B', 1):.2f}. Add per_doubling * longer to a's rating."
assert abs(predict_vote(_r, 60, "A", "B", 2) - expected(1120, 1000)) < 1e-9, "Two doublings at 60 points are worth 120 points. Multiply per_doubling by longer."
_f, _t = fit_style(long_votes)
assert 50 < _t < 80, f"The fitted taste should be near the 60 that we set. Yours is {_t:.1f}. For length, add surprise * longer: a long lead that wins and a short answer that loses both speak for a taste."
assert sorted(_f, key=_f.get, reverse=True)[0] != "Dune", f"Dune should no longer lead. Yours: {_f}."
</script>
<div data-hint>What length is worth in this vote is <code>per_doubling * longer</code>. It is added to the rating of a.</div>
<div data-hint>The second gap is <code>surprise * longer</code>.</div>
</py-cell>

Dune falls from 1092 to 984, fourth place, where it belongs. The fit finds 66 points per doubling against the 60 that we set.

It works here because each model's answers vary in length. If Dune were *always* exactly four times as long, no fit could tell "good" from "long". And it only removes what you thought of measuring. A friendly tone, flattery, or a confident wrong answer stays in the score.

### When one number is not enough

A rating puts all models on one line. Preferences need not fit on a line.

<py-cell id="d3-circle" title="Three models in a circle" uses="arena_votes">
<script type="text/x-python" data-part="starter">
# each beats the next one in 7 of 10 battles
pairs = [("Poet", "Coder"), ("Coder", "Tutor"), ("Tutor", "Poet")]
circle = [(a, b, float(i < 7)) for a, b in pairs for i in range(10)]
show(fit(circle))
print("predicted, Poet against Coder:", expected(1000, 1000), "  observed: 0.7")
</script>
</py-cell>

All three get 1000, and the prediction for every pair is 50%, while each pair really splits 70 to 30. Before you trust a rating, compare the predicted and observed win rates pair by pair. A smaller version of the same problem is everywhere: a model may lead in code and trail in writing. The overall rating is then an average over whatever the voters happened to type. Look at the board for a category before the overall one.

### Should you build an arena for your own product?

| Situation | Better choice |
|---|---|
| Two versions, a fixed set of inputs | Grade both on the same inputs and [compare the pairs](#/l/11-evals/comparing-two-versions) |
| Many versions, no right answer, a judge that can only compare | Pairwise comparisons plus a fit over all votes |
| Users in production | An [A/B test](#/l/11-evals/online-evals-and-ab-tests) on what they do, not on what they say |
| The answer can be checked | [Code checks](#/l/11-evals/code-checks-first). Do not vote on facts |

If a model does the voting, everything in the lesson on [LLM as judge](#/l/11-evals/llm-as-judge) applies: show each pair in both orders, and check the judge against people first. Judges have a taste for length too, so log the lengths from the first day.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The ranking changes when you re-run on the same votes | Vote-by-vote Elo over a file in another order | Reverse the file. Use one fit |
| Everything is upside down | `expected(rb, ra)`, or the score is the right model's | One vote: the winner must gain |
| Ratings drift upwards over months | A bug takes no points from the loser, or new models enter above the average | The sum of ratings after each vote |
| A new model is first after 40 votes | The rank ignores the range | Print the rank spread. Set a minimum number of votes |
| The fit never settles | A model with no losses or no wins | Count wins and losses first |
| Two boards disagree by 100 points | They have different zero points | Compare gaps, never raw scores |

### In production

- **Hide the names** until the vote is in, and swap left and right at random. Otherwise you measure the brand and the seat.
- **Store the raw votes** with the time, the exact model version, both lengths, the category and an id for the voter. You can always fit again. You can never recover what you did not store.
- **Pin versions.** A fit assumes that a model does not change. If a provider updates one behind the same name, start a new entry.
- **Cap votes per person**, and redraw people rather than votes when you compute ranges.
- **Publish every entry**, or say how many you tried.

### Harder exercises

1. In the Play box, find the smallest number of extra votes that puts Elm first with K = 64. How many does "at once" need? Explain the difference.
2. Change `simulate(TRUTH, 1200)` in step 4 to 4,800 votes. Which ranks are settled now, and which pair still is not? How large is that pair's true gap, and what does `votes_needed` say about it?
3. Write `check_pairs(votes, ratings)`: for each pair, the observed win rate, the predicted one, and the number of battles. Run it on the circle and on `VOTES`.
4. In Experiment 2, give voters `taste=0`. Does Dune's rank return to 4? What does `fit_style` report for the taste, and why is it not exactly 0?

### Interview questions

**A vendor says its model is number 1 on an arena, 15 points ahead. Do you switch?**
Fifteen points is a win rate of about 52%. I would ask for the rank spread and the number of votes, check the category that is closest to our use, and then run our own examples. The rank gets the model on the short list, not into production.

**Why did the public arena drop Elo for Bradley-Terry?**
Elo updates after each game, so later games weigh more and the order changes the result. That suits players who change. A model version is fixed and all votes are at hand, so one fit over everything is steadier and gives better ranges.

**What does a confidence interval on an arena score not cover?**
Anything that all voters share: a taste for long answers, a certain kind of question, a missed factual error. It covers only the luck of which votes came in. It also says nothing about entries that were tried and withdrawn.

**How would you detect that a model wins by style?**
Log length and formatting per answer, add them to the regression, and see whether the rating falls. Then check correctness separately on questions with a known answer.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="about half: 53 percent">

Two models are 23 points apart on a board. What does that gap mean, and what does the rating 1552 mean alone?

<div slot="answer">

The leader wins about 53 of 100 battles. Alone, 1552 means nothing: only gaps carry information, and adding the same number to every rating changes no prediction.

</div>
</recall-q>
<recall-q id="r2">

Why do the same votes give two different leaders under Elo, and what do arenas for models do instead?

<div slot="answer">

Elo moves after each vote, so late votes weigh more. A model does not change between votes. So arenas fit one set of ratings to all votes at once (Bradley-Terry), and the order drops out.

</div>
</recall-q>
<recall-q id="r3">

Name two ways in which a narrow range around an arena score can still be misleading.

<div slot="answer">

The provider may have entered many variants and shown the best: ten identical entries with 1,000 votes each gain about 17 points. And voters may share a taste, such as long answers. More votes then make the wrong order more certain.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="chatbot-arena-paper,arena-ranking-method,arena-leaderboard-policy,arena-style-control,lmsys-elo-to-bradley-terry,leaderboard-illusion,dropping-preferences-rankings"></res-list>
