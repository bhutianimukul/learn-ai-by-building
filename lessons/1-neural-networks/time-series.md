---
id: 1-neural-networks/time-series
title: Classical ML 9: time series
build: Three forecasts of daily traffic, a naive one, a seasonal one and a regression, and a test that never lets a forecast see the future.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["weights", "dot-product"]
widget: time-series
sources:
  - Hyndman and Athanasopoulos, Forecasting: Principles and Practice (3rd ed), Some simple forecasting methods | https://otexts.com/fpp3/simple-methods.html | opened 2026-12-26
  - Hyndman and Athanasopoulos, Evaluating point forecast accuracy | https://otexts.com/fpp3/accuracy.html | opened 2026-12-26
  - Hyndman and Athanasopoulos, Time series cross-validation | https://otexts.com/fpp3/tscv.html | opened 2026-12-26
  - Hyndman and Athanasopoulos, Some useful predictors | https://otexts.com/fpp3/useful-predictors.html | opened 2026-12-26
  - Hyndman and Athanasopoulos, Distributional forecasts and prediction intervals | https://otexts.com/fpp3/prediction-intervals.html | opened 2026-12-26
  - scikit-learn 1.10, TimeSeriesSplit | https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.TimeSeriesSplit.html | opened 2026-12-26
  - Prometheus documentation, Query functions | https://prometheus.io/docs/prometheus/latest/querying/functions/ | opened 2026-12-26
  - Oreshkin et al., N-BEATS | https://arxiv.org/abs/1905.10437 | 2019, revised 2020
---

How many requests will your service get in the next two weeks? The answer decides how many machines you reserve and how much model budget you ask for. The data is a [[time series|time-series]]: one number per day, in order. The order changes two things. Yesterday tells you a lot about today, so very simple forecasts are hard to beat. And the usual way of testing a model, on rows picked at random, gives a score that is too good.

### What runs on this page

- **Made-up data**: twelve weeks of daily requests, in thousands. We planted the rule behind them: a start of 200, plus 1 for every day that passes, plus a part for the weekday, plus random noise with a typical size of 6. Day 0 is a Monday.
- **Plain Python.** Every number is computed here. No language model runs. Libraries named on this page (scikit-learn, Prometheus) were read about, not run.

## Predict

It is Sunday night. You know ten weeks of traffic. The last seven days, Monday to Sunday, were 254, 267, 280, 262, 262, 220 and 218 thousand requests. You need a forecast for each of the next 14 days.

<predict-q id="p-worst" kind="choice">

Three lazy forecasts. Which one is the **worst**?

- Every day equals the average of all ten weeks, 224
- <span data-correct>Every day equals the last known day, 218</span>
- Every day equals the same weekday of the last week

<div slot="reveal">

**Repeating the last day.** It misses by 47.8 thousand a day on average. The plain average misses by 41.6, and repeating last week by 13.9.

The newest value sounds like the best one to trust. But the last day was a Sunday, and Sundays are quiet. One day carries its weekday with it. End the known days on a Friday, Thursday or Wednesday (68 to 66 in Play) and the miss is about half.

</div>
</predict-q>

## Play

The line is what you know. The dots are what happened next. The coloured line is a forecast made from the known days only. Three things to try:

1. Switch between the three forecasts and compare the average misses.
2. With **Repeat the last day** drawn, move **Days you know** from 70 to 69, 68, 67 and 66. Why does the miss fall so much?
3. Set it back to 70 and tick **A new customer**. Which forecast wins now?

<cut-bench id="cb"></cut-bench>

The player builds the three forecasts for your settings, one row at a time. It stops twice to ask you something.

<flow-player flow="two-weeks-ahead" input-from="#cb" title="Three forecasts of the same days"></flow-player>

## The idea

### Three parts of a series

Look at the line in Play. It is made of three things:

- **Trend**: it slowly rises.
- **[[Seasonality|seasonality]]**: a pattern that repeats with a fixed length. Here the length is 7 days.
- **Noise**: what is left. Nobody can forecast it.

Each forecast uses more of this than the one before.

| Forecast | What it says | What it knows |
|---|---|---|
| [[Naive|naive-forecast]] | Every day equals the last known day | The latest level |
| [[Seasonal naive|seasonal-naive]] | Every day equals the same weekday of the last week | The level and the week |
| Regression | start of the weekday + growth × day number | The level, the week and the growth |

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 236" role="img" aria-label="Three forecasts after a cut. Naive is flat. Seasonal naive repeats the last wave at the same height. The regression repeats the wave and rises with it.">
  <path class="ink" d="M14 150 q14 -34 30 -4 q8 20 16 -6 q14 -34 30 -4 q8 20 16 -6"/>
  <path class="ink" d="M112 30 L112 176"/>
  <text x="84" y="22" font-size="16">the cut</text>
  <path class="ink" d="M116 146 L200 146"/>
  <text x="206" y="152" font-size="16">naive</text>
  <path class="ink" d="M116 112 q14 -34 30 -4 q8 20 16 -6 q14 -34 30 -4"/>
  <text x="206" y="112" font-size="16">last week</text>
  <path class="ink hl" d="M116 76 q14 -36 30 -10 q8 18 16 -12 q14 -36 30 -10"/>
  <text x="206" y="56" font-size="16">+ growth</text>
  <text x="14" y="206" font-size="16" class="soft">only days left of the cut</text>
  <text x="14" y="226" font-size="16" class="soft">may be used</text>
</svg>
</figure>

### Measure the miss

Subtract, drop the sign, take the average. That is the [[mean absolute error|mean-absolute-error]], or MAE. It is in the unit of the data, so you can say it out loud: "we miss by 14 thousand requests on a normal day."

Here is the first week after the cut, with the seasonal naive forecast:

| | Mon | Tue | Wed | Thu | Fri | Sat | Sun |
|---|---|---|---|---|---|---|---|
| Forecast (last week) | 254 | 267 | 280 | 262 | 262 | 220 | 218 |
| What happened | 269 | 279 | 291 | 282 | 278 | 232 | 223 |

<predict-q id="i-mae" kind="number" answer="13" tolerance="0.05">

Compute the MAE of this week by hand.

<div slot="reveal">

**13.** The misses are 15, 12, 11, 20, 16, 12 and 5. They add up to 91, and 91 ÷ 7 = 13.

Now look at the signs: the truth was higher on all seven days. A miss with a pattern is something you have not modelled yet. Here it is the growth.

</div>
</predict-q>

### The cut

A forecast is always made at some moment. Everything before that moment is known, and nothing after it is. A test must copy this: pick a **cut**, give the model only the days before it, and score it on the days after. How far ahead you must see is the [[horizon|forecast-horizon]]: here 14 days.

Think of replaying a log against an old state of a database. The comparison stops here: a replay fails loudly when a row from the future is missing. A model that saw the future does not fail. It just gets a lovely score.

## Code along

Four steps. Replace each `____` and press **Run**.

Loaded for you: `DAYS`, the 84 days, and `WEEKDAYS`. Also `fit(rows, ys)`, which returns the best weights as in the [linear regression lesson](#/l/1-neural-networks/linear-regression), and `dot(row, weights)`.

### Step 1: two forecasts without any training

`known` is a list of days, oldest first. `ahead` is how many days to forecast.

<py-cell id="s1-naive" title="Step 1 · repeat a day, repeat a week" uses="day_counts">
<script type="text/x-python" data-part="starter">
def naive(known, ahead):
    return [____ for k in range(ahead)]                  # the last known day, every time

def seasonal_naive(known, ahead):
    last_week = known[-7:]
    return [last_week[____] for k in range(ahead)]       # k = 0, 7, 14 all want the first one

known = DAYS[:70]
print("last week:     ", known[-7:])
print("naive:         ", naive(known, 10))
print("seasonal naive:", seasonal_naive(known, 10))
</script>
<script type="text/x-python" data-part="solution">
def naive(known, ahead):
    return [known[-1] for k in range(ahead)]             # the last known day, every time

def seasonal_naive(known, ahead):
    last_week = known[-7:]
    return [last_week[k % 7] for k in range(ahead)]      # k = 0, 7, 14 all want the first one

known = DAYS[:70]
print("last week:     ", known[-7:])
print("naive:         ", naive(known, 10))
print("seasonal naive:", seasonal_naive(known, 10))
</script>
<script type="text/x-python" data-part="check">
_k = [1, 2, 3, 4, 5, 6, 7, 8, 9]
assert naive(_k, 3) == [9, 9, 9], f"With 1 to 9 known, naive says 9 for every day. Yours says {naive(_k, 3)}. The last item of a list is known[-1]."
assert seasonal_naive(_k, 3) == [3, 4, 5], f"With 1 to 9 known, the last week is 3 to 9, and the next day has the same weekday as 3. Yours starts with {seasonal_naive(_k, 3)}. Expected [3, 4, 5]."
assert seasonal_naive(_k, 9) == [3, 4, 5, 6, 7, 8, 9, 3, 4], f"After seven days the week starts again. Yours says {seasonal_naive(_k, 9)}. Use the remainder: k % 7."
</script>
<div data-hint>The last known day is <code>known[-1]</code>. It does not depend on <code>k</code>.</div>
<div data-hint>Days 0 to 6 ahead use positions 0 to 6 of last week. Day 7 uses position 0 again: <code>k % 7</code>. An <code>IndexError</code> means you used <code>k</code> alone.</div>
</py-cell>

### Step 2: a split that respects time

<py-cell id="s2-cut" title="Step 2 · cut, forecast, score" uses="day_counts" needs="s1-naive">
<script type="text/x-python" data-part="starter">
def split_by_time(days, ahead):
    return ____, ____                 # everything before the last `ahead` days, and those last days

def mae(truth, guesses):
    return ____                       # the average size of the misses

known, future = split_by_time(DAYS, 14)
print("known days:", len(known), "  days to score on:", len(future))
for method in (naive, seasonal_naive):
    print(f"{method.__name__:15} average miss {mae(future, method(known, 14)):.1f}")
</script>
<script type="text/x-python" data-part="solution">
def split_by_time(days, ahead):
    return days[:-ahead], days[-ahead:]      # everything before the last `ahead` days, and those last days

def mae(truth, guesses):
    return sum(abs(t - g) for t, g in zip(truth, guesses)) / len(truth)

known, future = split_by_time(DAYS, 14)
print("known days:", len(known), "  days to score on:", len(future))
for method in (naive, seasonal_naive):
    print(f"{method.__name__:15} average miss {mae(future, method(known, 14)):.1f}")
</script>
<script type="text/x-python" data-part="check">
_a, _b = split_by_time(list(range(10)), 3)
assert list(_b) == [7, 8, 9], f"With days 0 to 9 and ahead = 3, the test is the last three days, [7, 8, 9]. Yours is {list(_b)}."
assert list(_a) == [0, 1, 2, 3, 4, 5, 6], f"The known part is everything before the test: 0 to 6. Yours is {list(_a)}. No day may be in both parts."
_m = mae([10, 10], [7, 13])
assert _m != 0, "Misses of 3 and -3 cancelled out. Drop the sign first: abs(t - g)."
assert abs(_m - 3) < 1e-9, f"Two misses of size 3 have an average of 3. Yours is {_m}. Divide by the number of days, and do not square."
</script>
<div data-hint>A negative index counts from the end: <code>days[-ahead:]</code> is the last part, and <code>days[:-ahead]</code> is the rest.</div>
<div data-hint><code>sum(abs(t - g) for t, g in zip(truth, guesses)) / len(truth)</code></div>
</py-cell>

47.8 and 13.9. These are your [[baselines|baseline]]. Anything you train must beat 13.9 on these days, or it is not worth running. The textbook by Hyndman and Athanasopoulos says it about any new method that loses to the simple ones: "the new method is not worth considering."

### Step 3: a regression on the calendar

The seasonal forecast was too low every day of that week, because traffic grows. A linear regression can learn the growth. It needs columns, and a day has none yet. You make them from the calendar:

- the number of the day, whose weight becomes the growth per day,
- one column per weekday, 1 on that weekday and 0 otherwise. Its weight becomes the level of that weekday.

<figure class="hand-note">
<svg viewBox="0 0 440 116" role="img" aria-label="Day 70 is a Monday. Its row is 70, then 1, 0, 0, 0, 0, 0, 0. The first weight is the growth, 0.97. The second is Monday's level, 199. Together about 267.">
  <text x="12" y="30" font-size="18">day 70, a Monday → [70, 1, 0, 0, 0, 0, 0, 0]</text>
  <path class="ink" d="M196 38 L160 60 M222 38 L262 60"/>
  <text x="70" y="80" font-size="17">70 × 0.97</text>
  <text x="164" y="80" font-size="17">+</text>
  <text x="200" y="80" font-size="17">Monday's 199</text>
  <text x="320" y="80" font-size="17">≈ 267</text>
  <path class="ink hl" d="M316 88 Q344 93 372 87"/>
  <text x="12" y="108" font-size="15" class="soft">every column is known for every future day</text>
</svg>
</figure>

<py-cell id="s3-regression" title="Step 3 · columns from the calendar" uses="day_counts" needs="s2-cut">
<script type="text/x-python" data-part="starter">
def calendar_row(day):
    return [day] + [____ for w in range(7)]        # 1 if this day is weekday w, else 0

def regression(known, ahead):
    n = len(known)
    weights = fit([calendar_row(d) for d in range(n)], known)
    return [dot(calendar_row(d), weights) for d in range(____)]     # the days to forecast

known, future = split_by_time(DAYS, 14)
print("row of day 70:", calendar_row(70))
weights = fit([calendar_row(d) for d in range(70)], known)
print("growth per day:", round(weights[0], 2))
print("levels:", {name: round(w) for name, w in zip(WEEKDAYS, weights[1:])})
print("average miss:", round(mae(future, regression(known, 14)), 1))
</script>
<script type="text/x-python" data-part="solution">
def calendar_row(day):
    return [day] + [1 if day % 7 == w else 0 for w in range(7)]     # 1 if this day is weekday w, else 0

def regression(known, ahead):
    n = len(known)
    weights = fit([calendar_row(d) for d in range(n)], known)
    return [dot(calendar_row(d), weights) for d in range(n, n + ahead)]     # the days to forecast

known, future = split_by_time(DAYS, 14)
print("row of day 70:", calendar_row(70))
weights = fit([calendar_row(d) for d in range(70)], known)
print("growth per day:", round(weights[0], 2))
print("levels:", {name: round(w) for name, w in zip(WEEKDAYS, weights[1:])})
print("average miss:", round(mae(future, regression(known, 14)), 1))
</script>
<script type="text/x-python" data-part="check">
assert calendar_row(8) == [8, 0, 1, 0, 0, 0, 0, 0], f"Day 8 is a Tuesday (day 0 is a Monday), so its row is [8, 0, 1, 0, 0, 0, 0, 0]. Yours is {calendar_row(8)}. The weekday of a day is day % 7."
_perfect = [100 + 2 * d + [0, 5, 0, 0, 0, -20, -30][d % 7] for d in range(42)]
_g = regression(_perfect[:28], 14)
assert len(_g) == 14, f"14 days were asked for and you returned {len(_g)}. The days to forecast run from n to n + ahead."
assert abs(_g[0] - _perfect[0]) > 1, "Your first forecast is for day 0, which is long past. The first unknown day has the number n, because the known days are 0 to n - 1."
assert mae(_perfect[28:], _g) < 1e-6, f"On data without noise the regression should be exact, and yours misses by {mae(_perfect[28:], _g):.2f}. The days to forecast are range(n, n + ahead)."
</script>
<div data-hint>The weekday of a day is <code>day % 7</code>. Compare it with <code>w</code>: <code>1 if day % 7 == w else 0</code>.</div>
<div data-hint>The known days have the numbers 0 to n - 1. The next ones are <code>range(n, n + ahead)</code>.</div>
</py-cell>

The miss falls to 4.8. The planted growth was 1 a day and the regression found 0.97. The noise alone has a typical size of 6, which makes an average miss of roughly 4.8 even for somebody who knows the rule. There is almost nothing left to win.

### Step 4: many cuts, not one

One cut is one story, and it may be a lucky one. So move the cut through the past: stand on day 28, forecast 14 days, score, step to day 29, and so on. This is a [[backtest]]. The textbook calls it evaluation on a rolling forecasting origin.

The last 14 days stay out of it. You choose a method with the backtest, and only then look at the final days, once. It is the validation and test rule from [overfitting and splits](#/l/1-neural-networks/overfitting-and-splits), with time in charge of the split.

<py-cell id="s4-backtest" title="Step 4 · a backtest" uses="day_counts" needs="s3-regression">
<script type="text/x-python" data-part="starter">
def backtest(days, method, first, ahead):
    scores = []
    for cut in range(first, len(days) - ahead + 1):
        guesses = method(____, ahead)              # what was known on that day
        truth = ____                               # the `ahead` days that followed
        scores.append(mae(truth, guesses))
    return scores

known, future = split_by_time(DAYS, 14)            # the future is not used here
for method in (naive, seasonal_naive, regression):
    s = backtest(known, method, 28, 14)
    print(f"{method.__name__:15} {len(s)} cuts   average {sum(s) / len(s):5.1f}   best {min(s):5.1f}   worst {max(s):5.1f}")
</script>
<script type="text/x-python" data-part="solution">
def backtest(days, method, first, ahead):
    scores = []
    for cut in range(first, len(days) - ahead + 1):
        guesses = method(days[:cut], ahead)        # what was known on that day
        truth = days[cut:cut + ahead]              # the `ahead` days that followed
        scores.append(mae(truth, guesses))
    return scores

known, future = split_by_time(DAYS, 14)            # the future is not used here
for method in (naive, seasonal_naive, regression):
    s = backtest(known, method, 28, 14)
    print(f"{method.__name__:15} {len(s)} cuts   average {sum(s) / len(s):5.1f}   best {min(s):5.1f}   worst {max(s):5.1f}")
</script>
<script type="text/x-python" data-part="check">
_seen = []
def _spy(known, ahead):
    _seen.append(list(known))
    return [known[-1]] * ahead
_s = backtest(list(range(10)), _spy, 5, 2)
assert [len(k) for k in _seen] == [5, 6, 7, 8], f"With 10 days, first = 5 and ahead = 2, the method should be given 5, 6, 7 and 8 known days. Yours gave it {[len(k) for k in _seen]}. Before the cut means days[:cut]."
assert _seen[0] == [0, 1, 2, 3, 4], f"At cut 5 the known days are 0 to 4. Yours handed over {_seen[0]}."
assert all(abs(x - 1.5) < 1e-9 for x in _s), f"On the series 0, 1, 2, ... naive misses by 1 and then by 2, so every cut scores 1.5. Yours are {_s}. The truth is days[cut:cut + ahead]."
</script>
<div data-hint>At the cut, the known days are <code>days[:cut]</code>. Day number <code>cut</code> itself is the first unknown one.</div>
<div data-hint>The truth is the next piece of the list: <code>days[cut:cut + ahead]</code>.</div>
</py-cell>

Over 29 cuts the averages are 27.4, 10.9 and 5.6. The order is the same as before, and now you also know the spread. The regression runs from 3.9 to 6.6. Naive runs from 16.6 to 47.9: the final test had caught it near its worst, on a Sunday. The 29 cuts overlap, so they are not 29 independent proofs.

## Break it

<break-it id="b1">

**Experiment 1: a shuffled test.** A model looks up the two closest days it knows with the same weekday, and answers with their average. We test it twice. First with 14 days picked at random from all 84. Then with the last 14 days.

<predict-q id="b1-p" kind="choice">

Over 200 random picks it misses by 7.6 on average. How large is the miss on the real future?

- About the same
- <span data-correct>About twice as large</span>
- About half as large

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · random days, then the future" uses="day_counts">
<script type="text/x-python" data-part="starter">
import random

def closest(known, day):
    same = sorted((d for d in known if d % 7 == day % 7), key=lambda d: (abs(d - day), d))
    return sum(DAYS[d] for d in same[:2]) / 2

def score(known, test):
    return mae([DAYS[d] for d in test], [closest(known, d) for d in test])

shuffled = []
for seed in range(200):
    ids = list(range(84))
    random.Random(seed).shuffle(ids)
    shuffled.append(score(ids[14:], ids[:14]))
print("random days, 200 times:", round(sum(shuffled) / 200, 1))
print("the last 14 days:      ", round(score(range(70), range(70, 84)), 1))
print("day 40 is answered from days", sorted((d for d in range(84) if d % 7 == 5 and d != 40), key=lambda d: abs(d - 40))[:2])
print("day 80 is answered from days", sorted((d for d in range(70) if d % 7 == 3), key=lambda d: abs(d - 80))[:2])
</script>
</py-cell>

<div slot="why">

**About twice as large: 14.9 against 7.6.** In the shuffled test, day 40 is answered from days 33 and 47, one week before and one week after. The growth cancels out. That is filling a hole, not forecasting. In real use there is no "after": day 80 is answered from days 66 and 59.

Not one of the 200 shuffles was as bad as the future. The worst gave 13.1. This is [[data leakage|data-leakage]] through the split, and it favours exactly the models that remember neighbours. scikit-learn's page for its time-based splitter says the other methods "would lead to training on future data and evaluating on past data".

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the world changes.** On day 60 a large new customer arrives and adds 60 thousand requests a day, for good. On day 70 you forecast two weeks.

<predict-q id="b2-p" kind="choice">

Which forecast has the smallest miss now?

- The regression on all 70 days, as before
- <span data-correct>Repeating last week</span>
- Repeating the last day

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a new customer" uses="day_counts">
<script type="text/x-python" data-part="starter">
moved = new_customer(DAYS)                 # +60 from day 60 on
known, future = moved[:70], moved[70:]

for method in (naive, seasonal_naive, regression):
    print(f"{method.__name__:15} {mae(future, method(known, 14)):.1f}")

weights = fit([calendar_row(d) for d in range(70)], known)
print("growth it learned:", round(weights[0], 2), "a day")

# One more column: 0 before the customer came, 1 from then on.
def row(day):
    return calendar_row(day) + [1 if day >= 60 else 0]

weights = fit([row(d) for d in range(70)], known)
print("with the new column:", round(mae(future, [dot(row(d), weights) for d in range(70, 84)]), 1))
print("the customer is worth", round(weights[-1]), "  growth", round(weights[0], 2))
</script>
</py-cell>

<div slot="why">

**Repeating last week: 13.9, as before.** After seven days it has forgotten the old world. The regression misses by 26.1. It believes in 70 days, and 60 of them are from before. It could not say "jump", so it said "faster growth": 1.59 a day.

The fix is a column for the event: 0 before, 1 after. The miss is 5.0 again. The textbook calls it a step variable. It works because **you** knew about the customer. Keep the simple forecast running beside the clever one. When the two start to disagree, something has changed.

</div>
</break-it>

## In real models

What we expect to last:

- **Simple forecasts come first.** They cost nothing, need no training, and tell you what a better model is worth.
- **The cut is the test.** Whatever the model, from a line to a neural network, it is scored on days after everything it has seen.
- **Every input must exist on the day you forecast.** The calendar does. Tomorrow's temperature does not.
- **A forecast is a range.** A planner needs to know how high it could go. Go deeper builds one.

<right-now checked="2026-12-26">

**Tools you may meet.** Read on their pages on 26 December 2026, not run here.

- **scikit-learn 1.10** has `TimeSeriesSplit(n_splits=5, max_train_size=None, test_size=None, gap=0)`. Each training set contains the ones before it. `gap` is the "number of samples to exclude from the end of each train set before the test set". The page asks for equally spaced samples.
- **Prometheus** has `predict_linear`, a straight line through a window of readings. It knows no weekdays. `double_exponential_smoothing` follows a level and a trend, and has to be switched on with a feature flag. In version 2 it was called `holt_winters`, which the docs say "caused confusion", since that name usually means a method that also has a season.

Sources: [TimeSeriesSplit](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.TimeSeriesSplit.html) · [Prometheus query functions](https://prometheus.io/docs/prometheus/latest/querying/functions/)

</right-now>

Neural networks forecast too. One known design, N-BEATS (2019), is a deep stack of ordinary layers. Its authors report beating a statistical benchmark by about 11% on public competition data. Read such a number the way you read your own: against which baseline, on which horizon, with which cut?

**What to do with this as an engineer**

1. Plot the series. Look for the week, the day, the holidays and the jumps.
2. Write the horizon down first. "Tomorrow" and "next quarter" are different problems.
3. Score naive and seasonal naive with a backtest. That is the number to beat.
4. Add a model only if it wins over many cuts, and keep the seasonal forecast beside it in production.
5. Log every forecast with the moment it was made. You cannot score it later without that.

## Go deeper

### Why the season must not be guessed from one week

The length of the season was given here: 7. In your data you can measure it. Take the series and the same series moved by 1, 2, 3 … days, and see how much they move together. That number is called the autocorrelation: near 1 when the two copies rise and fall together, near 0 when they do not. Subtract the trend first, because two rising copies always move together. For our days it is then 0.45 at 1, −0.61 at 4 and 0.86 at 7: a week.

A traffic series by the hour often has two seasons, 24 hours and 168 hours. Seasonal naive should then copy the same hour of the same weekday: 168 hours back, not 24.

### A column that will not be there

Yesterday is a strong hint for today. So people add it as an input, called a **lag**: lag 1 is yesterday, lag 7 is a week ago. Here is a rule with lags and no training: *the same weekday last week, plus how much yesterday differed from its own week before*.

`guess[d] = days[d - 7] + (days[d - 1] - days[d - 8])`

For tomorrow, everything on the right is known. For the day after tomorrow, "yesterday" is tomorrow, and nobody has measured it. There are two honest ways out: put your own forecast in its place, or use only lags at least as long as the horizon. The dishonest way is an accident. In your table of past days, the column "yesterday" is always filled.

<py-cell id="d1-lag" title="Exercise · yesterday, two weeks ahead" uses="day_counts">
<script type="text/x-python" data-part="starter">
def with_real_yesterday(days, cut, ahead):
    # The accident: on every test day it reads the real day before.
    return [days[d - 7] + days[d - 1] - days[d - 8] for d in range(cut, cut + ahead)]

def with_own_forecast(known, ahead):
    seen = list(known)
    for _ in range(ahead):
        guess = ____                 # the same rule, read from the end of `seen`
        ____                         # tomorrow, this guess is "yesterday"
    return seen[len(known):]

cheat, honest = [], []
for cut in range(28, 71):
    truth = DAYS[cut:cut + 14]
    cheat.append(mae(truth, with_real_yesterday(DAYS, cut, 14)))
    honest.append(mae(truth, with_own_forecast(DAYS[:cut], 14)))
print("cuts:", len(cheat))
print("scored with the real yesterday:", round(sum(cheat) / len(cheat), 1))
print("scored with its own forecasts: ", round(sum(honest) / len(honest), 1))
</script>
<script type="text/x-python" data-part="solution">
def with_real_yesterday(days, cut, ahead):
    # The accident: on every test day it reads the real day before.
    return [days[d - 7] + days[d - 1] - days[d - 8] for d in range(cut, cut + ahead)]

def with_own_forecast(known, ahead):
    seen = list(known)
    for _ in range(ahead):
        guess = seen[-7] + seen[-1] - seen[-8]      # the same rule, read from the end of `seen`
        seen.append(guess)                          # tomorrow, this guess is "yesterday"
    return seen[len(known):]

cheat, honest = [], []
for cut in range(28, 71):
    truth = DAYS[cut:cut + 14]
    cheat.append(mae(truth, with_real_yesterday(DAYS, cut, 14)))
    honest.append(mae(truth, with_own_forecast(DAYS[:cut], 14)))
print("cuts:", len(cheat))
print("scored with the real yesterday:", round(sum(cheat) / len(cheat), 1))
print("scored with its own forecasts: ", round(sum(honest) / len(honest), 1))
</script>
<script type="text/x-python" data-part="check">
_k = [10, 20, 30, 40, 50, 60, 70, 13]
_g = with_own_forecast(_k, 3)
assert len(_g) == 3, f"3 days were asked for and you returned {len(_g)}. Append each guess to seen."
assert _g[0] == 23, f"Known: 10, 20, 30, 40, 50, 60, 70, 13. The next day copies the 20 of a week before, plus yesterday's surprise, 13 - 10 = 3. That is 23. Yours says {_g[0]}. From the end of seen: a week before the next day is seen[-7], yesterday is seen[-1], and a week before yesterday is seen[-8]."
assert _g == [23, 33, 43], f"Each guess becomes the next yesterday, so the 3 is carried on: [23, 33, 43]. Yours is {_g}."
assert _k == [10, 20, 30, 40, 50, 60, 70, 13], "Your function changed the list it was given. Work on the copy, seen."
</script>
<div data-hint>The next day is one past the end of <code>seen</code>. So a week before it is <code>seen[-7]</code>, yesterday is <code>seen[-1]</code>, and a week before yesterday is <code>seen[-8]</code>.</div>
<div data-hint>Then <code>seen.append(guess)</code>. An <code>IndexError</code> or a repeated value usually means the guess was not appended.</div>
</py-cell>

9.5 against 12.4, over 43 cuts. The first number answers "how good is tomorrow's forecast, on each of 14 days?" The second answers the question you had: 14 days from tonight. Plain seasonal naive gets 11.2 on the same cuts. So the honest score rejects this rule, and the other one would have sold it.

The same mistake has quieter forms: a moving average centred on the day (it reads days after it), a value that is corrected later in the warehouse, a missing day filled with the average of both neighbours. The test for all of them is one question: *what did this cell of the table contain on the day of the cut?*

### Exercise: a range instead of a number

Capacity is not planned for the middle case. A [[prediction interval|prediction-interval]] gives a low and a high number that should hold the truth with a chosen probability, say 80%. Formulas exist when the misses follow a bell curve: the textbook gives 1.28 standard deviations to each side for 80% and 1.96 for 95%. There is a way with no such assumption. The backtest already produced hundreds of misses. Sort them and cut off the ends.

<py-cell id="d2-range" title="Exercise · the middle 80% of past misses" uses="day_counts">
<script type="text/x-python" data-part="starter">
def past_errors(days, method, first, ahead):
    errors = []
    for cut in range(first, len(days) - ahead + 1):
        for t, g in zip(days[cut:cut + ahead], method(days[:cut], ahead)):
            errors.append(____)               # truth minus guess, WITH its sign
    return sorted(errors)

def middle(errors, share=0.8):
    drop = int(len(errors) * (1 - share) / 2 + 1e-9)       # how many to cut off at each end
    return ____, ____                         # the smallest and the largest that stay

known, future = DAYS[:70], DAYS[70:]
errors = past_errors(known, regression, 28, 14)
low, high = middle(errors)
print(len(errors), "past errors. The middle 80% lies from", round(low, 1), "to", round(high, 1))

guesses = regression(known, 14)
inside = sum(g + low <= t <= g + high for t, g in zip(future, guesses))
print("final two weeks:", inside, "of", len(future), "days inside the range")
print("highest day: forecast", round(max(guesses)), "  with the range", round(max(guesses) + high), "  truth", max(future))
</script>
<script type="text/x-python" data-part="solution">
def past_errors(days, method, first, ahead):
    errors = []
    for cut in range(first, len(days) - ahead + 1):
        for t, g in zip(days[cut:cut + ahead], method(days[:cut], ahead)):
            errors.append(t - g)              # truth minus guess, WITH its sign
    return sorted(errors)

def middle(errors, share=0.8):
    drop = int(len(errors) * (1 - share) / 2 + 1e-9)       # how many to cut off at each end
    return errors[drop], errors[len(errors) - 1 - drop]    # the smallest and the largest that stay

known, future = DAYS[:70], DAYS[70:]
errors = past_errors(known, regression, 28, 14)
low, high = middle(errors)
print(len(errors), "past errors. The middle 80% lies from", round(low, 1), "to", round(high, 1))

guesses = regression(known, 14)
inside = sum(g + low <= t <= g + high for t, g in zip(future, guesses))
print("final two weeks:", inside, "of", len(future), "days inside the range")
print("highest day: forecast", round(max(guesses)), "  with the range", round(max(guesses) + high), "  truth", max(future))
</script>
<script type="text/x-python" data-part="check">
_e = past_errors([5, 5, 5, 9, 1], naive, 2, 1)
assert _e != [0, 4, 8], "You dropped the sign. A range has two different ends, so keep it: t - g."
assert _e == [-8, 0, 4], f"On 5, 5, 5, 9, 1 naive makes the errors 0, 4 and -8 (truth minus guess), sorted -8, 0, 4. Yours are {_e}."
_m = middle(list(range(20)))
assert _m == (2, 17), f"Of the errors 0 to 19, 80% is 16 values: drop two at each end and keep 2 to 17. Yours returned {_m}. The largest that stays is errors[len(errors) - 1 - drop]."
assert middle([1, 2, 3], share=1.0) == (1, 3), f"With share = 1 nothing is dropped, so the answer is (1, 3). Yours is {middle([1, 2, 3], share=1.0)}. errors[-drop] goes wrong when drop is 0."
</script>
<div data-hint>The error keeps its sign: <code>t - g</code>. Positive means the truth was higher than the forecast.</div>
<div data-hint>After sorting, drop <code>drop</code> values at each end. What stays runs from <code>errors[drop]</code> to <code>errors[len(errors) - 1 - drop]</code>.</div>
</py-cell>

The range runs from −9.1 to 6.0, and 11 of the 14 final days fall inside: 79%, where 80% was promised. With 14 days that is a weak check, not a proof. The range leans to the low side because in this backtest the regression guessed too high more often than too low.

We pooled all 14 distances into one list. For a naive forecast that would be wrong: its misses grow with the distance, and the textbook notes that intervals usually get wider with the horizon. With enough history, keep one list per distance.

And a range from the past knows only the past. The new customer of Experiment 2 would have been far outside it.

### Scores you can compare

An MAE of 4.8 thousand means nothing to a team whose service gets 300 requests a day. Two ways to remove the unit:

- **A percentage error** divides each miss by the truth. It breaks when the truth is zero or close to it, which a quiet service has every night. It also punishes forecasts that are too high more than ones that are too low.
- **A scaled error** divides the MAE by the average change from one week to the next inside the known days. Here that is 8.4. The regression gets 4.8 ÷ 8.4 = 0.57 and seasonal naive 13.9 ÷ 8.4 = 1.65. This is the idea of MASE, the mean absolute scaled error. Below 1 means better than the average week-to-week repeat on the known days. Seasonal naive itself lands above 1 here, because its second week is two weeks away from its source.

### Which method, when

| Situation | Start with |
|---|---|
| Horizon of one step, no season | Naive |
| A clear week or day | Seasonal naive |
| Season and steady growth, events you know about | Regression on the calendar |
| Level and growth that drift slowly | Exponential smoothing: a running average in which old days count less and less |
| Thousands of related series, plus prices, holidays and other inputs | One model for all of them, often boosted trees or a network |

One warning about [decision trees](#/l/1-neural-networks/decision-trees): they answer with averages of what they have seen, so they cannot forecast a value above their training data. On a growing series, let them predict the change from last week, not the level.

### Common bugs

| What you see | Likely cause | What to do |
|---|---|---|
| Great in validation, poor from day one | Shuffled split, or a column that is filled later | Split by time. Ask what each cell held on the day of the cut |
| The forecast looks like the truth moved right by one day | The model has learned to repeat yesterday | Compare with naive at the real horizon |
| Every miss has the same sign | Missing trend, or a jump | Plot the signed misses over time |
| One day a year is absurd | A holiday, or the clock change: a day with 23 or 25 hours | A column for the event. Count in UTC, group by local day |
| "no single answer" from the fit | Fewer than 7 weekdays seen, or a weekday column for all 7 plus a constant | More days, or drop one column |

The last row has a name, the dummy variable trap: seven weekday columns always add up to 1, so a separate constant says the same thing twice. Our row has no constant for this reason.

### In production

- **Refit on a schedule and watch the live error.** Compare each day with the forecast made for it. When the error leaves the range of the backtest for several days, look for a jump before you retrain.
- **Demand is not what you served.** If the service refused requests during an outage, the log shows the capacity, not the demand. Mark those days and leave them out.
- **The cost of a miss is not symmetric.** Too few machines means errors, too many means money. Plan on the high end of a range that matches that cost, not on the middle.

### Harder exercises

1. In Step 4, change `ahead` to 1. The averages become 18.3, 7.8 and 5.2. Which method gains most from a short horizon, and why does the regression hardly move?
2. In Experiment 2, fit the regression only on the days from 60 on. There are 10 of them. What does it do with the growth, and would you trust it?
3. Give the regression only the first 13 days of `DAYS`, then only the first 7. What does the solver say about the second, and why?

### Interview questions

**How would you forecast traffic for capacity planning?**
Ask for the horizon and for the cost of being too low. Plot, find the seasons, score seasonal naive with a backtest at that horizon. Then try a regression with growth, calendar and known events. Deliver a range, and plan on its upper end.

**Why not ordinary cross-validation?**
It trains on days after the test days. Neighbouring days are alike, so a model can fill holes instead of forecasting. In the lesson the same model scored 7.6 on random days and 14.9 on the future.

**Your model beats naive by 40%. Good?**
Not yet. With a weekly pattern, naive is the wrong opponent. Compare with seasonal naive, over many cuts, at the horizon you need, with only the inputs you will have on the day.

**A good regression has turned bad. What do you check?**
The signs of the misses. All the same from one day on means a jump. Find the event and give it a column, or fit on a shorter window.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Name the two lazy forecasts every time-series model must beat, and say when the first one is a poor opponent.

<div slot="answer">

Naive (repeat the last value) and seasonal naive (repeat the value of the same weekday, hour or month from the last season). Naive is a poor opponent when there is a season: from a Sunday it missed by 47.8, while repeating last week missed by 13.9.

</div>
</recall-q>
<recall-q id="r2">

Why does a shuffled test flatter a forecast, and what replaces it?

<div slot="answer">

With random days the model knows days on both sides of each test day, so it fills holes. In use there is no after. Replace it with a cut in time: train before, score after. Repeat with many cuts (a backtest) and keep the last days for one final test.

</div>
</recall-q>
<recall-q id="r3">

Your table has a column "requests yesterday" and you forecast 14 days ahead. What goes wrong, and what are the two honest ways out?

<div slot="answer">

In past data the column is always filled, but for day 2 to day 14 nobody will have measured yesterday. The score is for a one-day forecast. Either feed the model its own forecasts, or use only lags of at least 14 days.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="fpp3-simple-methods,fpp3-time-series-cv,fpp3-forecast-accuracy,sklearn-time-series-split,prometheus-query-functions,n-beats-paper"></res-list>
