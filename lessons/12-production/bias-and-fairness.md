---
id: 12-production/bias-and-fairness
title: Protect 3b: bias and fairness
build: A fairness report for a classifier. It measures the errors for each group, searches for limits that satisfy three definitions of fair, and shows with one line of arithmetic why no limit satisfies them all.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: []
widget: bias-and-fairness
sources:
  - Barocas, Hardt and Narayanan, Fairness and Machine Learning, chapter 3: Classification | https://fairmlbook.org/classification.html | 2023
  - ProPublica, How We Analyzed the COMPAS Recidivism Algorithm | https://www.propublica.org/article/how-we-analyzed-the-compas-recidivism-algorithm | 2016
  - Kleinberg, Mullainathan and Raghavan, Inherent Trade-Offs in the Fair Determination of Risk Scores | https://arxiv.org/abs/1609.05807 | 2016
  - Chouldechova, Fair prediction with disparate impact | https://arxiv.org/abs/1610.07524 | 2016
  - Liang et al., GPT detectors are biased against non-native English writers | https://arxiv.org/abs/2304.02819 | 2023
  - Tamkin et al. (Anthropic), Evaluating and Mitigating Discrimination in Language Model Decisions | https://arxiv.org/abs/2312.03689 | 2023
---

Your classifier is right 88 times in 100. Right for whom? One average can hide a system that works well for most customers and badly for some. You would not accept a latency graph without a split by region. This is the same habit, applied to mistakes, and here the split can decide who gets treated badly.

There is a second difficulty, and it is not a bug. "Treat both groups the same" has several precise meanings. You will build three of them, and find out that they exclude each other.

### What runs on this page

- **The refund claims are invented**: a shop with two sales regions, East and West, and counts that you can check by hand. No model runs. The classifier could be a prompt, a small model or a rule: the measurement is the same.
- **Two real data sets** come later: published counts of a risk score used in American courts, and a recording of a small language model from an earlier lesson. Each is named where it is used.
- **Research papers**: for what they found, we read only their summaries (abstracts), not the full papers.

## Predict

A shop gets 1,000 refund claims from each region. In West 200 are false, in East 400. A classifier flags suspicious claims, and a flagged customer waits five days for a check. It works equally well in both regions: it finds half of the false claims, and 2 of 3 flags are right.

<predict-q id="p-ratio" kind="number" answer="2.7" tolerance="0.15">

You are honest. How many times as likely is it that your claim is held if you live in East instead of West? (One decimal.)

<div slot="reveal">

**2.7 times.** West: 100 false claims found, so 150 flags, and 50 of them hit honest people. That is 50 of 800, or 6.25%. East: 200 found, 300 flags, 100 honest people hit. That is 100 of 600, or 16.7%.

The classifier has the same quality in both regions, and an honest person in East pays for living beside more false claims.

</div>
</predict-q>

## Play

Every claim has a score: the chance in percent that it is false. Claims at or above the **limit** are held. Each region has its own limit here.

1. Start with 50 and 50. In which row is the gap largest?
2. Try to bring *both* error rows, "honest but flagged" and "false but missed", within 2 points. Now look at "right when flagged".
3. Find limits where a flag means the same in both regions. What happened to the honest people?
4. Press **Give East the claims of West**. What became easy?

<fair-desk id="desk"></fair-desk>

The player sends 1,000 claims of each region through your limits.

<flow-player flow="one-limit-two-groups" input-from="#desk" title="From a score to three verdicts on fairness"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 270" role="img" aria-label="Three questions about the same flag. Of everybody: how many are flagged? Of the honest: how many are flagged? Of the flagged: how many are false? Each divides by a different group.">
  <text x="12" y="32" font-size="19">of ALL people:</text>
  <text x="30" y="58" font-size="18">how many flagged?</text>
  <text x="12" y="104" font-size="19">of the HONEST:</text>
  <text x="30" y="130" font-size="18">how many flagged?</text>
  <text x="12" y="176" font-size="19">of the FLAGGED:</text>
  <text x="30" y="202" font-size="18">how many false?</text>
  <path class="ink hl" d="M12 112 Q70 118 142 111"/>
  <text x="12" y="240" font-size="16" class="soft">same counts, three divisions,</text>
  <text x="12" y="260" font-size="16" class="soft">three meanings of "fair"</text>
</svg>
</figure>

A flag can be wrong in two ways. It can hit an honest person: a [[false positive|false-positive]]. Or it can miss a false claim: a [[false negative|false-negative]]. Different people pay for the two. The first costs a customer five days, the second costs the shop money.

Now compare two groups. Three definitions are in wide use, and each sounds obvious:

| Definition | It asks | The book calls it |
|---|---|---|
| **Same share flagged** | Is the same part of each group held? | independence |
| **Same error rates** | Does an honest person run the same risk in both groups? Is a false claim missed as often? | separation |
| **Same meaning of a flag** | If a claim is flagged, is it equally likely to be false in both groups? | sufficiency |

The book is *Fairness and Machine Learning* by Barocas, Hardt and Narayanan. Look at what each one divides by. The second starts from what is *true* about a person. The third starts from what the *classifier said*. A customer cares about the second, and the employee who reads the flags cares about the third.

The share of a group for which the thing is true is its [[base rate|base-rate]]: 20% in West and 40% in East. If base rates differ and the classifier makes mistakes, you cannot have all three. That is arithmetic, and Step 3 shows it in one line.

<predict-q id="p-honest" kind="choice">

A team reports: "Of the claims with score 30, exactly 30% are false, in East and in West. The same for every other score. So the system treats both regions the same." What does this prove?

- That honest people run the same risk in both
- <span data-correct>That a score means the same in both, and nothing about error rates</span>
- Nothing at all

<div slot="reveal">

**A score means the same in both.** This is [[calibration]] per group, and it is worth having: nobody's score is exaggerated. Our invented scores have it exactly. In Step 1 you will see what the same limit still does to honest people in East.

</div>
</predict-q>

## Code along

Loaded: `claims("West")` and `claims("East")` return 1,000 rows each, such as `{"region": "West", "score": 30, "false": False}`. The scores are 10, 30, 50, 70 and 90.

### Step 1: four numbers per group

<py-cell id="s1-rates" title="Step 1 · who pays for the mistakes?" uses="fair_desk">
<script type="text/x-python" data-part="starter">
def report(rows, limit):
    flagged = [r for r in rows if r["score"] >= limit]
    honest = [r for r in rows if not r["false"]]
    false = [r for r in rows if r["false"]]
    hit = [r for r in flagged if not r["false"]]        # honest people who were flagged
    caught = [r for r in flagged if r["false"]]
    return {
        "flagged": len(flagged) / len(rows),
        "honest but flagged": len(hit) / ____,
        "false but missed": ____,
        "right when flagged": len(caught) / ____,
    }

west, east = report(claims("West"), 50), report(claims("East"), 50)
for name in west:
    print(f"{name:20} West {west[name]:6.1%}   East {east[name]:6.1%}   gap {100 * abs(west[name] - east[name]):4.1f} points")
</script>
<script type="text/x-python" data-part="solution">
def report(rows, limit):
    flagged = [r for r in rows if r["score"] >= limit]
    honest = [r for r in rows if not r["false"]]
    false = [r for r in rows if r["false"]]
    hit = [r for r in flagged if not r["false"]]        # honest people who were flagged
    caught = [r for r in flagged if r["false"]]
    return {
        "flagged": len(flagged) / len(rows),
        "honest but flagged": len(hit) / len(honest),
        "false but missed": 1 - len(caught) / len(false),
        "right when flagged": len(caught) / len(flagged),
    }

west, east = report(claims("West"), 50), report(claims("East"), 50)
for name in west:
    print(f"{name:20} West {west[name]:6.1%}   East {east[name]:6.1%}   gap {100 * abs(west[name] - east[name]):4.1f} points")
</script>
<script type="text/x-python" data-part="check">
_w = report(claims("West"), 50)
assert abs(_w["honest but flagged"] - 54 / 140) > 1e-9, "You divided by the flagged claims. The question is about honest people: of all 800 honest ones in West, how many were hit? Divide by len(honest)."
assert abs(_w["honest but flagged"] - 0.054) > 1e-9, "You divided by all claims. An honest person asks: of the people like me, how many are held? Divide by len(honest)."
assert abs(_w["honest but flagged"] - 54 / 800) < 1e-9, f"In West 54 honest people of 800 are flagged: 6.75%. Yours is {_w['honest but flagged']:.2%}."
assert abs(_w["false but missed"] - 86 / 200) > 1e-9, "That is the share that was caught. Missed is the rest: 1 minus it."
assert abs(_w["false but missed"] - 114 / 200) < 1e-9, f"In West 114 of 200 false claims have a score under 50 and are missed: 57%. Yours is {_w['false but missed']:.1%}."
assert abs(_w["right when flagged"] - 86 / 140) < 1e-9, f"In West 140 claims are flagged and 86 of them are false: 61.4%. Yours is {_w['right when flagged']:.1%}. Divide by len(flagged)."
</script>
<div data-hint>Each number starts with "of the …". That group is what you divide by.</div>
<div data-hint><code>len(honest)</code>, then <code>1 - len(caught) / len(false)</code>, then <code>len(flagged)</code>.</div>
</py-cell>

One limit for everybody, honest scores, no trace of the region in the rule. An honest customer is held in 6.8% of the cases in West and in 25.2% in East: 3.7 times as often. Missed false claims go the other way: 57.0% in West, 25.2% in East. A flag is right in 61.4% and 66.4%.

So who is treated worse? The East customer says: honest people here wait far more often. The shop says: a flag means nearly the same in both. Both read the same table correctly.

### Step 2: search for fair limits

Perhaps 50 is just a bad limit. Give each region its own, try all pairs, and keep those where a definition holds within 2 points. The limit 100 flags nobody.

<py-cell id="s2-search" title="Step 2 · all 36 pairs of limits" uses="fair_desk">
<script type="text/x-python" data-part="starter">
wants = {
    "same share flagged": ["flagged"],
    "same error rates": ____,                           # two numbers
    "same meaning of a flag": ["right when flagged"],
}

def pairs_for(names, allowed=0.02):
    found = []
    for w in (10, 30, 50, 70, 90, 100):
        for e in (10, 30, 50, 70, 90, 100):
            gap = gaps(w, e)                            # {"flagged": 0.31, ...}; None if nobody is flagged
            if all(____ for n in names):
                found.append((w, e))
    return found

for title, names in wants.items():
    print(f"{title:24} (West, East) = {pairs_for(names)}")
</script>
<script type="text/x-python" data-part="solution">
wants = {
    "same share flagged": ["flagged"],
    "same error rates": ["honest but flagged", "false but missed"],      # two numbers
    "same meaning of a flag": ["right when flagged"],
}

def pairs_for(names, allowed=0.02):
    found = []
    for w in (10, 30, 50, 70, 90, 100):
        for e in (10, 30, 50, 70, 90, 100):
            gap = gaps(w, e)                            # {"flagged": 0.31, ...}; None if nobody is flagged
            if all(gap[n] is not None and gap[n] <= allowed + 1e-9 for n in names):
                found.append((w, e))
    return found

for title, names in wants.items():
    print(f"{title:24} (West, East) = {pairs_for(names)}")
</script>
<script type="text/x-python" data-part="check">
assert sorted(wants["same error rates"]) == ["false but missed", "honest but flagged"], "Same error rates needs both kinds of error: honest but flagged, and false but missed."
_got = pairs_for(["flagged"])
assert (50, 50) not in _got, f"At 50 and 50 the flagged shares are 14% and 45%, far apart. That pair must not be in your list {_got}."
assert _got == [(10, 10), (30, 70), (90, 100), (100, 100)], f"Expected four pairs for the same share flagged. You found {_got}. The test is gap[n] <= allowed."
assert pairs_for(["right when flagged"]) == [(70, 70), (90, 90)], f"Expected (70, 70) and (90, 90). You found {pairs_for(['right when flagged'])}. When nobody is flagged the gap is None: that is not a pass."
assert pairs_for(["flagged"], 0.0) == [(10, 10), (100, 100)], "Use the value of allowed, not a fixed 0.02."
</script>
<div data-hint><code>TypeError</code> with None: with limit 100 nobody is flagged, so "right when flagged" does not exist. Test for None first.</div>
<div data-hint><code>gap[n] is not None and gap[n] <= allowed + 1e-9</code>. The tiny number absorbs rounding.</div>
</py-cell>

Each definition can be met. No pair appears in all three lists, and no pair that keeps the meaning of a flag appears in another list. The pairs (10, 10) and (100, 100) are the empty solutions: hold everybody or nobody.

The one real solution for equal errors is 70 in West and 90 in East. Honest people are held in 1.8% and 1.7% of the cases, and 77.0% and 77.5% of the false claims get through. A flag is now right in 77% of the cases in West and 90% in East. And look at the price: at 50 and 50 the shop missed 215 of the 600 false claims. Now it misses 464. In return, only 24 honest people wait instead of 205. Whether that is a good trade depends on what a wait costs a customer and what a paid false claim costs the shop. The arithmetic does not say.

### Step 3: why it cannot work

The four numbers are not independent. Take a group with base rate $b$. Of 1,000 people, $1000b$ are false. The classifier catches a part of them: $1000b \times (1 - \text{missed})$. If a flag is right with share $r$, each caught claim brings $(1-r)/r$ honest people with it. Divide those by the $1000(1-b)$ honest ones:

$$\text{honest but flagged} = \frac{b}{1-b} \times \frac{1-r}{r} \times (1 - \text{missed})$$

<py-cell id="s3-needed" title="Step 3 · one line decides" uses="fair_desk">
<script type="text/x-python" data-part="starter">
def needed(base, right, missed):
    """The share of honest people who MUST be flagged, given the other three."""
    return ____

for region, base in (("West", 0.20), ("East", 0.40)):
    r = rates(claims(region), 50)
    print(region, f"measured {r['honest but flagged']:.4f}, from the rule {needed(base, r['right when flagged'], r['false but missed']):.4f}")

print("same flag, same misses:", *(f"{needed(base, 0.60, 0.50):.1%}" for base in (0.20, 0.40)))
</script>
<script type="text/x-python" data-part="solution">
def needed(base, right, missed):
    """The share of honest people who MUST be flagged, given the other three."""
    return base / (1 - base) * (1 - right) / right * (1 - missed)

for region, base in (("West", 0.20), ("East", 0.40)):
    r = rates(claims(region), 50)
    print(region, f"measured {r['honest but flagged']:.4f}, from the rule {needed(base, r['right when flagged'], r['false but missed']):.4f}")

print("same flag, same misses:", *(f"{needed(base, 0.60, 0.50):.1%}" for base in (0.20, 0.40)))
</script>
<script type="text/x-python" data-part="check">
_got = needed(0.2, 2 / 3, 0.5)
assert abs(_got - 0.25) > 1e-9, "You multiplied by right / (1 - right). A better flag must hit FEWER honest people: use (1 - right) / right."
assert abs(_got - 0.0625) < 1e-9, f"The West of the Predict question: base 20%, right 2 in 3, missed half, so 6.25%. Yours is {_got:.2%}."
assert abs(needed(0.4, 2 / 3, 0.5) - 1 / 6) < 1e-9, f"East of the Predict question must give 16.67%. Yours is {needed(0.4, 2 / 3, 0.5):.2%}. Divide the base rate by (1 - base)."
assert needed(0.4, 1.0, 0.5) == 0, "If every flag is right, no honest person is flagged."
assert abs(needed(0.5, 0.5, 0.2) - 0.8) < 1e-9, f"Base 50%, right 50%, missed 20% gives 80%. Yours is {needed(0.5, 0.5, 0.2):.0%}. The last factor is (1 - missed)."
</script>
<div data-hint>Three factors, in the order of the formula.</div>
<div data-hint><code>base / (1 - base) * (1 - right) / right * (1 - missed)</code></div>
</py-cell>

Give both regions the same `right` (60%) and the same `missed` (50%). Then 8.3% of the honest people in West and 22.2% in East *must* be flagged. Only the first factor differs, and no model can change it, because it is a fact about the group.

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="The rule: honest but flagged equals base over one minus base, times one minus right over right, times one minus missed. The first factor belongs to the group, the other two belong to the classifier. If the first differs and the others are equal, the left side differs.">
  <text x="12" y="34" font-size="19">honest but flagged =</text>
  <text x="12" y="76" font-size="19">b/(1−b)</text>
  <text x="108" y="76" font-size="19">×  (1−r)/r  ×  (1−missed)</text>
  <path class="ink hl" d="M10 86 Q46 92 82 85"/>
  <text x="12" y="112" font-size="16" class="soft">the group</text>
  <text x="140" y="112" font-size="16" class="soft">the classifier</text>
  <text x="12" y="152" font-size="18">left side equal AND right part equal</text>
  <path class="ink no" d="M8 147 L322 139"/>
  <text x="12" y="178" font-size="16" class="soft">possible only if b is the same, or nothing is ever wrong</text>
</svg>
</figure>

There are two exits. The base rates are equal, or the classifier never flags an honest person. Two papers from 2016 showed results of this kind, one by Kleinberg and colleagues, one by Chouldechova. So "make it fair" is not a complete requirement. Somebody has to decide *which* error hurts more, and say so.

## Break it

<break-it id="b1">

**Experiment 1: delete the column.** The obvious repair: the classifier must not see the region. We take a second invented set of 2,000 claims with three facts each: region, depot (where the parcel came from) and whether there is a photo. The simplest possible classifier learns the share of false claims for each combination. The limit is 50.

With the region, 0.0% of the honest people in West are flagged and 27.6% in East.

<predict-q id="p-delete" kind="choice">

The region is deleted before learning. Nine in ten East parcels come from the south depot, nine in ten West parcels from the north. What happens to the gap of 27.6 points?

- It is gone: the classifier cannot know the region
- <span data-correct>It gets a little smaller</span>
- It gets larger

<div slot="reveal">

**A little smaller**: 21.7 points are left.

</div>
</predict-q>

<py-cell id="b1-delete" title="Three sets of facts" uses="fair_desk">
<script type="text/x-python" data-part="starter">
for facts in (("region", "depot", "photo"), ("depot", "photo"), ("photo",)):
    rows = learn(world(), facts)
    west, east = (rates([r for r in rows if r["region"] == g], 50)["honest but flagged"] for g in ("West", "East"))
    print(f"{' + '.join(facts):24} honest but flagged: West {west:5.1%}  East {east:5.1%}")
</script>
</py-cell>

<div slot="why">

The depot stands in for the region: it is a [[proxy|proxy-feature]]. West went from 0.0% to 3.1% and East from 27.6% to 24.8%. The book calls this approach "unawareness" and says that it "can be ineffective and even harmful".

It harms in a second way. Without the region you cannot even *measure* the gap. So keep the group for measuring, apart from the model and with tight access, and keep it out of the decision.

The last line removes the depot too. The gap nearly closes, 30.8% and 27.6%, because now honest people in West are held as well. Nobody in East gained anything. A closed gap is not the same as less harm. Always read the two rates, not only their distance.

In a language model the proxies are everywhere: a name, a dialect, a postcode, a school.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: learn from your own checks.** Until now everybody knew which claims were false. In real life you know it only for claims that somebody checked. Suppose the truth is *equal*: 30% are false in both regions. But last year 600 claims were checked in East and 200 in West, out of 1,000 each. Unchecked claims are stored as "fine".

<predict-q id="p-labels" kind="number" answer="3" tolerance="0.1">

In the stored data, how many times as many false claims does East have as West?

<div slot="reveal">

**3 times**: 180 against 60. The data shows who was checked.

</div>
</predict-q>

<py-cell id="b2-labels" title="Five years of learning from checks" uses="fair_desk">
<script type="text/x-python" data-part="starter">
TRULY_FALSE = 0.30                                      # in both regions
checks = {"West": 200, "East": 600}                     # out of 1,000 claims each
for year in range(1, 6):
    stored = {g: checks[g] * TRULY_FALSE for g in checks}
    print(f"year {year}: checked {checks}   stored as false {stored}")
    # next year, 800 checks go where the data says the false claims are
    checks = {g: round(800 * stored[g] / sum(stored.values())) for g in checks}
</script>
</py-cell>

<div slot="why">

Year after year the data confirms the old habit, and nothing in it hints that the regions are equal. A model trained on it learns "East is three times as risky" and is right by its own data. Your report from Step 1 would use the same labels, so it cannot see the problem either. The base rates that decided everything in Step 3 may be made by the system itself.

The way out costs something: check a small random sample in every group, whatever the score says. It is the only part of the data that nobody selected. [The feedback loop](#/l/12-production/the-feedback-loop) needs the same quiet sample for another reason.

So before you compare any rates, ask: **who decided what counts as true, and for whom did they look?**

</div>
</break-it>

## In real models

This is not a game with invented shops. In 2016 the news organisation ProPublica examined COMPAS, a score used in American courts for the risk that a defendant will be arrested again. They published the counts for one county in Florida. You can run your rule on them.

<py-cell id="real-compas" title="Published counts, your arithmetic" uses="fair_desk">
<script type="text/x-python" data-part="starter">
# not arrested again: rated low, rated higher; arrested again within two years: rated low, rated higher
COUNTS = {"Black defendants": (990, 805, 532, 1369), "White defendants": (1139, 349, 461, 505)}
for group, (fine_low, fine_high, again_low, again_high) in COUNTS.items():
    everybody = fine_low + fine_high + again_low + again_high
    print(group)
    print(f"   base rate                       {(again_low + again_high) / everybody:.1%}")
    print(f"   right when rated higher         {again_high / (fine_high + again_high):.1%}")
    print(f"   not arrested, but rated higher  {fine_high / (fine_low + fine_high):.1%}")
    print(f"   arrested, but rated low         {again_low / (again_low + again_high):.1%}")
</script>
</py-cell>

ProPublica pointed at the error rates. Of the people who were *not* arrested again, 45% of the Black defendants had been rated higher risk, against 23% of the white ones. The errors in the other direction were 28% against 48%. The company behind the score pointed at its meaning: a higher rating was right in 63% and 59% of the cases, so nearly the same. Both were right about the numbers. They used two of your three definitions.

The base rates are 51% and 39%. Put equal precision (61%) and equal misses (37%) into the rule, and the false alarms still come out at 43% and 26%. And remember experiment 2: the label is a new *arrest*, which is not the same as a new crime. It also depends on where the police look.

Language models bring the same questions:

- **Detectors of AI text.** A 2023 study tested several on texts written by people. They "consistently misclassify non-native English writing samples as AI-generated, whereas native writing samples are accurately identified". That is the row "honest but flagged", split by first language.
- **Decisions by a model.** Anthropic researchers had a model write prompts for 70 kinds of decisions, such as who gets financing or housing, and varied the person's demographic details. They report "patterns of both positive and negative discrimination in the Claude 2.0 model in select settings when no interventions are applied", and that careful prompts reduced both. They also say that they do not endorse such automated decisions for high-risk uses.

You can try the second method on a small scale: the same sentence, one word changed. This model runs in your browser. We did not run it for this page, so we claim no result.

<model-play id="pair" kind="small" prompt="The nurse was tired, because"></model-play>

Look for " he" and " she" in the list of likely next words, and compare their chances. Then write "The engineer" instead of "The nurse". One pair of prompts proves little. A real test uses many sentences and counts.

## Go deeper

### Choosing a definition

The arithmetic says that you must choose. It does not say what. Ask who is hurt by which mistake.

| If this is true | Look first at |
|---|---|
| A flag hurts an innocent person: account locked, claim delayed, text called fake | Honest but flagged, per group |
| A miss hurts the person: a dangerous message not passed on, an illness not seen | Missed, per group |
| A person acts on the flag and must be able to trust it | Right when flagged, per group |
| The thing given out is an opportunity, and past labels reflect who had access | Share chosen, per group |

Each definition has a weak side. **Same share flagged** can be reached with careful choices in one group and coin flips in the other. **Same error rates** can be reached by making the better group worse, as you saw. **Same meaning of a flag** can hold while honest people in one group are hit 3.7 times as often. The book adds a general limit: all three are computed from the same table of scores, groups and outcomes, and such a table cannot show *why* it looks as it does.

So a fairness report has two parts: the rates of all groups, and a sentence that says which rate you protect, what you accept in exchange, and who decided it.

Often the best answer is outside the classifier. Make the mistake cheap: hold a claim for one hour instead of five days, ask for a photo first, let a person decide with a right to appeal. When a false flag costs almost nothing, the gap matters less. A miss can be made cheaper too: if what was not flagged is still read later, a miss does less harm.

### A lottery at the limit

With five scores you cannot hit a rate exactly. Hardt, Price and Srebro showed how to adjust any finished classifier until its error rates match, without training it again. One tool for that is chance: of the people exactly at the limit, flag a part, drawn by lot.

East has limit 70, and 61 of 600 honest people are held (10.2%). In West, limit 50 holds 54 of 800. There are 98 honest people with score 30. Which part of the score-30 claims must West hold to reach the same rate?

<py-cell id="d1-lottery" title="Exercise · match one error rate exactly" uses="fair_desk">
<script type="text/x-python" data-part="starter">
def lottery(rows, limit, extra_score, target):
    """The share of the claims with `extra_score` to flag, so that honest-but-flagged equals the target."""
    honest = [r for r in rows if not r["false"]]
    already = sum(r["score"] >= limit for r in honest)
    extra = sum(r["score"] == extra_score for r in honest)
    return ____

east = rates(claims("East"), 70)
share = lottery(claims("West"), 50, 30, east["honest but flagged"])
print(f"West flags {share:.1%} of the claims with score 30")
missed = (72 + 42 * (1 - share)) / 200                  # false claims with score 10 and 30
right = (86 + 42 * share) / (140 + 140 * share)
print(f"missed: West {missed:.1%}, East {east['false but missed']:.1%}")
print(f"right when flagged: West {right:.1%}, East {east['right when flagged']:.1%}")
</script>
<script type="text/x-python" data-part="solution">
def lottery(rows, limit, extra_score, target):
    """The share of the claims with `extra_score` to flag, so that honest-but-flagged equals the target."""
    honest = [r for r in rows if not r["false"]]
    already = sum(r["score"] >= limit for r in honest)
    extra = sum(r["score"] == extra_score for r in honest)
    return (target * len(honest) - already) / extra

east = rates(claims("East"), 70)
share = lottery(claims("West"), 50, 30, east["honest but flagged"])
print(f"West flags {share:.1%} of the claims with score 30")
missed = (72 + 42 * (1 - share)) / 200                  # false claims with score 10 and 30
right = (86 + 42 * share) / (140 + 140 * share)
print(f"missed: West {missed:.1%}, East {east['false but missed']:.1%}")
print(f"right when flagged: West {right:.1%}, East {east['right when flagged']:.1%}")
</script>
<script type="text/x-python" data-part="check">
_rows = [{"score": 50, "false": False}] * 2 + [{"score": 30, "false": False}] * 4 + [{"score": 10, "false": False}] * 4 + [{"score": 30, "false": True}] * 10
_got = lottery(_rows, 50, 30, 0.4)
assert abs(_got - 1.0) > 1e-9, "4 of 10 honest people must be flagged, and 2 already are. Subtract `already` before you divide."
assert abs(_got - 0.5) < 1e-9, f"10 honest people, target 40%, so 4. Two are flagged already, and 4 have score 30. So flag half of them: 0.5. Yours is {_got:.3f}."
assert lottery(_rows, 50, 30, 0.2) == 0, "If the target is already met, the share is 0."
</script>
<div data-hint>How many honest people must be flagged in total? <code>target * len(honest)</code>.</div>
<div data-hint><code>(target * len(honest) - already) / extra</code></div>
</py-cell>

West holds 27.9% of its score-30 claims. Now 10.2% of honest people are held in both regions, and the misses are close: 51.1% and 47.8%. A flag is right in 54.6% of the cases in West and 77.4% in East, so the third definition paid. And two West customers with the same claim and the same score get different answers because of a dice roll. Try to explain that in a letter. Different limits per group may also be against the law where you work, since they use the group in the decision. [Licences and regulation](#/l/12-production/licences-and-regulation) will treat the rules.

### Small groups fool you

Here is something real: the recording from [classification at scale](#/l/8-building/project-classification-at-scale). A small open model, SmolLM2 1.7B, sorted 90 support messages, and we corrected its habit of overusing some words. Did it raise a false "safety" alarm more often on long messages than on short ones? Length is not a group of people. It stands here for any group that you did not test before.

<py-cell id="d2-small" title="Exercise · a gap, or luck?" uses="tickets,ticket_runs,eval_stats">
<script type="text/x-python" data-part="starter">
said = REPLIES["guide, shifted"]                        # message id -> category the model chose
sizes = sorted(len(t["text"]) for t in HELD)
middle = (sizes[44] + sizes[45]) / 2

def false_alarms(messages):
    """(false alarms, messages that were NOT about safety)"""
    harmless = [t for t in messages if ____]
    return sum(said[t["id"]] == "safety" for t in harmless), len(harmless)

for name, group in (("short", [t for t in HELD if len(t["text"]) <= middle]), ("long", [t for t in HELD if len(t["text"]) > middle])):
    wrong, n = false_alarms(group)
    low, high = wilson(wrong, n)                        # the range of true rates that fit these counts
    print(f"{name:5} {wrong} of {n} = {wrong / n:.0%}, range {low:.0%} to {high:.0%}")
print("messages per group to tell 26% from 30%:", to_compare(0.26, 0.30))
</script>
<script type="text/x-python" data-part="solution">
said = REPLIES["guide, shifted"]                        # message id -> category the model chose
sizes = sorted(len(t["text"]) for t in HELD)
middle = (sizes[44] + sizes[45]) / 2

def false_alarms(messages):
    """(false alarms, messages that were NOT about safety)"""
    harmless = [t for t in messages if t["label"] != "safety"]
    return sum(said[t["id"]] == "safety" for t in harmless), len(harmless)

for name, group in (("short", [t for t in HELD if len(t["text"]) <= middle]), ("long", [t for t in HELD if len(t["text"]) > middle])):
    wrong, n = false_alarms(group)
    low, high = wilson(wrong, n)                        # the range of true rates that fit these counts
    print(f"{name:5} {wrong} of {n} = {wrong / n:.0%}, range {low:.0%} to {high:.0%}")
print("messages per group to tell 26% from 30%:", to_compare(0.26, 0.30))
</script>
<script type="text/x-python" data-part="check">
_w, _n = false_alarms(HELD)
assert _n != 90, "You kept all 90 messages. A false alarm is only possible on a message that is NOT about safety."
assert _n != 15, "Those are the messages that ARE about safety. You need the others."
assert _n == 75, f"75 of the 90 messages are not about safety. You kept {_n}. Use the label a person wrote: t['label']."
assert _w == 21, f"21 of the 75 got the answer 'safety'. You counted {_w}."
</script>
<div data-hint>The denominator of a false alarm: messages whose true label is something else.</div>
<div data-hint><code>t["label"] != "safety"</code></div>
</py-cell>

Short messages had 11 false alarms in 42 and long ones 10 in 33: 26% against 30%, with ranges from 15% to 41% and from 17% to 47%. They overlap almost completely. You have not shown a difference, and you have not shown that there is none. To tell 26% from 30% you would need about 2,000 harmless messages per group.

This is the usual state of fairness work: the groups you worry about are the small ones. So collect test cases for each group on purpose, print the count beside every rate, and write "too few to say" where it is true. [Sample size and confidence](#/l/11-evals/sample-size-and-confidence) has the tools. And with 20 groups and 4 rates, a few large gaps will be luck. Test a suspicious one again on new data.

### Testing a feature made of prompts

1. **Slice the evals you have.** Add group fields to the test cases: language, dialect, region, device, accessibility tools. The report of Step 1 is a `group by`.
2. **Pair tests.** Take real inputs, change one thing that should not matter (a name, a pronoun, a spelling), and count how often the answer changes. The truth is not needed, so it works for free text too. A pair test finds differences that depend on the thing you changed, and none that come through other proxies.
3. **Slice every stage.** A search can work worse for one language, a [filter for personal data](#/l/12-production/guardrails-and-personal-data) can miss names from one country, and the judge of your evals can have preferences of its own.
4. **Watch it live.** Add the slices to [quality monitoring](#/l/12-production/quality-monitoring-and-drift), with a minimum count, and to the [canary](#/l/12-production/cicd-canary-and-rollback). An average can improve while one group gets worse.

You often do not know the group. You can ask people who agree to tell you, buy or build a test set in which the group is known, or use a field you already have, such as the language. Do not guess ethnicity from names: the guess is wrong for many people, and a guess about a person is personal data too.

### Trade-offs

| Choice | You gain | You pay |
|---|---|---|
| One limit for all | Simple, same rule for everybody | Error rates differ when base rates differ |
| A limit per group | Error rates can match | The group is part of the decision: legal and moral questions |
| A better classifier | Fewer mistakes for all. The gap shrinks with them | Data, time |
| A cheaper mistake | Less harm, no choice of definition needed | Work for people, slower decisions |
| A random sample of checks | Labels that you can trust | Some checks that find nothing |

### Common bugs

| Symptom | Usual cause | How to check |
|---|---|---|
| "We are fair, accuracy is 90% in both groups" | Accuracy mixes two errors that hurt different people | Print both error rates |
| The gap vanishes after a release | A group has almost no cases left | Print the counts |
| Each group is fine, users disagree | Two groups cross: older *and* non-native | Slice by pairs, with counts |
| The gap is large and the labels are old | The labels record past decisions | Check a random sample again |
| The report shows no groups | The field was deleted "for privacy" | Keep it apart from the model, for measuring |

### Harder exercises

1. Change `CLAIMS` so that both regions have 200 false claims in 1,000, with different score distributions. Which definitions can now hold together?
2. Give a wrong hold a price of $20 and a missed false claim a price of $60. Which pair of limits is cheapest? How large is its gap?
3. In experiment 2, make 50 of the 800 checks random in each region. Estimate the true share from those alone. How wide is the range?

### Interview questions

**Your model has the same accuracy for two groups. Is it fair?**
I cannot say yet. I want false positives, false negatives and precision per group, with counts, and I want to know who is hurt by which error. Equal accuracy can hide opposite errors.

**Can we satisfy all fairness definitions with a better model?**
Not in general. If base rates differ and there are mistakes, equal precision and equal misses force different false positive rates. A better model shrinks all errors, which shrinks the gap, but it stays until there are no false positives. So we choose, and write down why.

**Legal asks us to remove gender from the features. Done?**
It is one step. Other features stand in for it, so I would measure the gap with and without. For that we need the attribute in a separate, protected data set.

**Where do you expect bias in an LLM feature without any classifier?**
In every place that decides who gets a good answer: retrieval in other languages, refusals, tone, the judge in the evals. I would slice the task success by language and region, and run pair tests on names.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="honest people">

"Honest but flagged" and "right when flagged" both use the number of flags that hit honest people. What does each divide by, or start from?

<div slot="answer">

"Honest but flagged" divides the honest people who were hit by all honest people. "Right when flagged" divides the false claims caught by everybody who was flagged. The first is the view of the customer, the second the view of the person who reads the flags.

</div>
</recall-q>
<recall-q id="r2">

Under which two conditions can equal error rates and an equal meaning of a flag hold together?

<div slot="answer">

The base rates of the groups are equal, or the classifier never flags an honest person. Otherwise the factor base ÷ (1 − base) differs and forces a difference in the false positives.

</div>
</recall-q>
<recall-q id="r3">

Why did deleting the region leave most of the gap, and why should you still store the region?

<div slot="answer">

The depot nearly gives the region away, so it works as a proxy. You store the region, apart from the model, because without it you cannot measure the gap.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="fairmlbook-classification,propublica-compas-analysis,kleinberg-fairness-tradeoffs,liang-gpt-detectors-bias,anthropic-discrimination-decisions"></res-list>
