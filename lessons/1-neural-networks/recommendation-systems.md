---
id: 1-neural-networks/recommendation-systems
title: Classical ML 8: recommendation systems
build: Matrix factorisation from scratch. You learn hidden tastes from a half-empty table of ratings, beat a baseline of averages, and see how clicks alone teach a model nothing.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["dot-product"]
widget: recommendation-systems
sources:
  - Koren, Bell and Volinsky, Matrix Factorization Techniques for Recommender Systems | https://datajobs.com/data-science-repo/Recommender-Systems-%5BNetflix%5D.pdf | August 2009
  - Google, Recommendation Systems course, Matrix factorization | https://developers.google.com/machine-learning/recommendation/collaborative/matrix | opened 2026-12-26
  - Google, Recommendation Systems course, Retrieval | https://developers.google.com/machine-learning/recommendation/dnn/retrieval | opened 2026-12-26
  - Google, Recommendation Systems course, Softmax training | https://developers.google.com/machine-learning/recommendation/dnn/training | opened 2026-12-26
  - Yi et al., Sampling-Bias-Corrected Neural Modeling for Large Corpus Item Recommendations | https://storage.googleapis.com/gweb-research2023-media/pubtools/5716.pdf | 2019
  - Covington, Adams and Sargin, Deep Neural Networks for YouTube Recommendations (abstract) | https://research.google/pubs/deep-neural-networks-for-youtube-recommendations/ | 2016
---

A shop, a video site and a help centre share one problem: thousands of items, and each user has touched a handful. Which one should you show next? You could describe every item and every user by hand. Or you could learn from the holes: people who agreed before will probably agree again. In this lesson you build [[matrix factorisation|matrix-factorisation]], which turns a table of ratings into a short list of numbers per user and per item. The same idea, with networks in place of lists, finds candidates in large systems today.

### What runs on this page

- **All ratings are made up by us.** A small table of five people and six films, and a larger one of 60 users and 40 films. In the larger one we planted two hidden tastes, so we know there is something to find.
- **Matrix factorisation runs in full**, in plain Python, in your browser.
- **No [[two-tower model|two-tower-model]] was trained for this page.** Go deeper explains one in outline and runs only the arithmetic of its loss.

## Predict

| | Car Chase | Space War | Big Heist | Quiet River | Old Letters | The Garden |
|---|---|---|---|---|---|---|
| Ana | 5 | 4 | · | 1 | 2 | · |
| Ben | 4 | 5 | 5 | · | 1 | 1 |
| Cleo | 1 | · | 2 | 5 | 4 | 5 |
| Dev | 2 | 1 | · | 4 | · | 5 |
| Emi | 5 | · | 4 | 2 | 1 | · |

<predict-q id="p-titles" kind="choice">

A model sees only the stars. No titles, no descriptions, no ages. Can it work out that Car Chase and Space War belong together, and Quiet River and The Garden?

- No. Without a description, a film is only a column number
- <span data-correct>Yes. The same people like them, and that is enough</span>
- Only if every person has rated every film

<div slot="reveal">

**Yes.** Whoever gives Car Chase a high score gives Space War a high score. That pattern is the signal. Learning from the behaviour of many users, without knowing what the items are, is called [[collaborative filtering|collaborative-filtering]].

In a moment the model will put one number on each film. It will be positive for three of them and negative for the other three, and nobody will have told it why.

</div>
</predict-q>

## Play

White cells are ratings. Coloured cells are guesses for films that the person has not rated.

1. With 1 taste, go from **0 rounds** to **300**. Whom does the model expect to like Big Heist: Ana or Dev?
2. Set the tastes to **0 (averages only)**. Why do the guesses for Ana and Dev come so close together now?
3. Set the tastes to **5**. The miss on the known ratings nearly disappears. Compare the count of numbers in the model with the count of ratings. Are you pleased?

<taste-bench id="bench"></taste-bench>

The player takes one rating from your table, the last one you typed or else the first, and shows how training uses it.

<flow-player flow="one-rating-nudge" input-from="#bench" title="One rating, one nudge"></flow-player>

## The idea

A guess is a sum of four parts:

**guess = average + user's habit + film's habit + (user's tastes · film's tastes)**

The first three are the boring part, and they matter. Some people rate everything high. Some films are liked by all. The 2009 paper by Koren, Bell and Volinsky, written while they led the Netflix competition, gives this example: the average over all films is 3.7 stars, Titanic tends to be rated 0.5 above average, and Joe rates 0.3 lower than average.

<predict-q id="p-joe" kind="number" answer="3.9" tolerance="0.001">

Without knowing Joe's tastes, what is the best first guess for his rating of Titanic?

<div slot="reveal">

**3.9**: 3.7 + 0.5 − 0.3. These offsets are called **biases**. A recommender that cannot beat them has learned no taste at all.

</div>
</predict-q>

The last part is where taste lives. Each user gets a short list of numbers, and so does each film. Their dot product is large when both point the same way.

<catch-up id="dot-product">

In this lesson: a user with tastes `[1, -1]` and a film with `[0.5, -0.8]` match by `1 × 0.5 + -1 × -0.8 = 1.3`. The guess goes up by 1.3 stars.

</catch-up>

<figure class="hand-note">
<svg viewBox="0 0 340 170" role="img" aria-label="A big table of users by films, mostly holes, is replaced by a thin table with two numbers per user and a flat table with two numbers per film.">
  <path class="ink" d="M20 34 H120 V134 H20 Z M20 59 H120 M20 84 H120 M20 109 H120 M45 34 V134 M70 34 V134 M95 34 V134"/>
  <text x="28" y="54" font-size="15">5</text><text x="77" y="79" font-size="15">2</text><text x="53" y="129" font-size="15">4</text>
  <text x="26" y="158" font-size="15" class="soft">mostly holes</text>
  <text x="134" y="92" font-size="24">≈</text>
  <path class="ink hl" d="M164 34 H194 V134 H164 Z"/>
  <text x="156" y="158" font-size="15" class="soft">users</text>
  <text x="204" y="92" font-size="20">·</text>
  <path class="ink hl" d="M220 68 H320 V98 H220 Z"/>
  <text x="250" y="122" font-size="15" class="soft">films</text>
</svg>
</figure>

These lists are [embeddings](#/l/0-start/embeddings-map): learned positions, where closeness means something. Here, nobody chose what each number stands for. Because they are hidden and found from the data, they are called [[latent factors|latent-factor]].

This also makes the table small. A full table of 60 × 40 has 2,400 cells. With 2 tastes and 1 habit each, 100 users and films need 300 numbers.

How are the numbers found? By [gradient descent](#/l/1-neural-networks/gradient-descent) on the ratings that exist. Guess, look at the miss, nudge everything that took part. Their other guesses move too. The holes take no part in training. This is what separates the method from [PCA](#/l/1-neural-networks/dimensionality-reduction), which needs every cell filled.

## Code along

Already loaded: `TRAIN` (720 ratings) and `HELD_OUT` (240 more, kept aside), each a list of `(user, film, stars)`. `rmse(rows, guess)` gives the typical miss in stars: the root of the mean squared miss. `guess` is a function of user and film.

### Step 1: the baseline of averages

<py-cell id="s1-averages" title="Step 1 · average, film, user" uses="taste_table">
<script type="text/x-python" data-part="starter">
def mean(values):
    return sum(values) / len(values) if values else 0

def averages(rows):
    middle = mean([stars for _, _, stars in rows])
    film = [mean([s - middle for _, f, s in rows if f == i]) for i in range(FILMS)]
    # what is left of each rating after the average AND the film's part are gone
    user = [mean([____ for v, f, s in rows if v == u]) for u in range(USERS)]
    return middle, film, user

middle, film, user = averages(TRAIN)
print("average:", round(middle, 2))
print("everyone gets the average: ", round(rmse(HELD_OUT, lambda u, i: middle), 2))
print("with film and user parts:  ", round(rmse(HELD_OUT, lambda u, i: middle + film[i] + user[u]), 2))
</script>
<script type="text/x-python" data-part="solution">
def mean(values):
    return sum(values) / len(values) if values else 0

def averages(rows):
    middle = mean([stars for _, _, stars in rows])
    film = [mean([s - middle for _, f, s in rows if f == i]) for i in range(FILMS)]
    # what is left of each rating after the average AND the film's part are gone
    user = [mean([s - middle - film[f] for v, f, s in rows if v == u]) for u in range(USERS)]
    return middle, film, user

middle, film, user = averages(TRAIN)
print("average:", round(middle, 2))
print("everyone gets the average: ", round(rmse(HELD_OUT, lambda u, i: middle), 2))
print("with film and user parts:  ", round(rmse(HELD_OUT, lambda u, i: middle + film[i] + user[u]), 2))
</script>
<script type="text/x-python" data-part="check">
_m, _f, _u = averages([(0, 0, 5), (1, 0, 4), (1, 1, 1)])
assert abs(_u[0] - 5 / 3) > 1e-6, "You took away the average only. User 0 rated one film, and that film is liked by all: its part has to go too. Subtract film[f]."
assert abs(_u[0] - 0.5) < 1e-6, f"User 0 gave 5 stars to a film that averages 4.5, so this user is 0.5 generous. Yours says {_u[0]:.3f}. What is left is s - middle - film[f]."
_m, _f, _u = averages(TRAIN)
assert abs(rmse(HELD_OUT, lambda u, i: _m + _f[i] + _u[u]) - 0.742) < 0.001, "The held-out miss should be 0.74 stars. Use the film of each rating, film[f]."
</script>
<div data-hint>Start from the stars and take away two things. The film of this rating is called <code>f</code> in the loop.</div>
<div data-hint><code>s - middle - film[f]</code></div>
</py-cell>

0.80 stars of miss for the plain average and 0.74 with habits. That is the number to beat.

### Step 2: learn from one rating

The nudges come from the slope of the squared miss, as in [linear regression](#/l/1-neural-networks/linear-regression). If the guess was too low, move the user's tastes towards the film's and the film's towards the user's. `rent` pulls every number a little towards 0. It is [weight decay](#/l/1-neural-networks/regularisation-and-dropout): a number must earn its size. One that helps to lower no miss still pays, so it shrinks towards 0.

<py-cell id="s2-step" title="Step 2 · one nudge" uses="taste_table">
<script type="text/x-python" data-part="starter">
def sgd_step(m, u, i, stars, rate=0.03, rent=0.05):
    miss = ____                                          # what was given, minus what we guessed
    m["bu"][u] += rate * (miss - rent * m["bu"][u])      # the user's habit
    m["bi"][i] += rate * (miss - rent * m["bi"][i])      # the film's habit
    p, q = m["p"][u], m["q"][i]                          # both tastes, as they were
    m["p"][u] = [a + rate * (miss * b - rent * a) for a, b in zip(p, q)]
    m["q"][i] = [____ for a, b in zip(p, q)]             # the mirror image of the line above
    return miss

m = new_model(2)
m["p"][0], m["q"][0] = [0.5, -0.2], [0.4, 0.3]
print("before:", round(predict(m, 0, 0), 3), "  tastes match", round(dot(m["p"][0], m["q"][0]), 3))
sgd_step(m, 0, 0, 5)
print("after: ", round(predict(m, 0, 0), 3), "  tastes match", round(dot(m["p"][0], m["q"][0]), 3))
</script>
<script type="text/x-python" data-part="solution">
def sgd_step(m, u, i, stars, rate=0.03, rent=0.05):
    miss = stars - predict(m, u, i)                      # what was given, minus what we guessed
    m["bu"][u] += rate * (miss - rent * m["bu"][u])      # the user's habit
    m["bi"][i] += rate * (miss - rent * m["bi"][i])      # the film's habit
    p, q = m["p"][u], m["q"][i]                          # both tastes, as they were
    m["p"][u] = [a + rate * (miss * b - rent * a) for a, b in zip(p, q)]
    m["q"][i] = [b + rate * (miss * a - rent * b) for a, b in zip(p, q)]
    return miss

m = new_model(2)
m["p"][0], m["q"][0] = [0.5, -0.2], [0.4, 0.3]
print("before:", round(predict(m, 0, 0), 3), "  tastes match", round(dot(m["p"][0], m["q"][0]), 3))
sgd_step(m, 0, 0, 5)
print("after: ", round(predict(m, 0, 0), 3), "  tastes match", round(dot(m["p"][0], m["q"][0]), 3))
</script>
<script type="text/x-python" data-part="check">
_m = new_model(2, average=3.0)
_m["p"][0], _m["q"][0] = [1.0, 0.0], [0.5, 1.0]
_miss = sgd_step(_m, 0, 0, 5, rate=0.1, rent=0.1)
assert abs(_miss + 1.5) > 1e-9, "Your miss has the wrong sign: with guess minus stars, every nudge makes the guess worse. Use stars - predict(m, u, i)."
assert abs(_miss - 1.5) < 1e-9, f"The guess was 3.5 and the rating 5, so the miss is 1.5. Yours is {_miss}."
_q = _m["q"][0]
assert abs(_q[0] - 0.645) < 1e-9 and abs(_q[1] - 0.99) < 1e-9, f"The film's tastes [0.5, 1.0] should become [0.645, 0.99]. Yours: {show(_q, 4)}. Start from the film's own number b, move by the miss times the USER's number a, and pay rent on b: b + rate * (miss * a - rent * b)."
</script>
<div data-hint>The miss is the stars minus <code>predict(m, u, i)</code>. In the last line, swap the roles of <code>a</code> and <code>b</code>.</div>
<div data-hint><code>b + rate * (miss * a - rent * b)</code></div>
</py-cell>

The guess moved a little, not all the way. One rating should not decide a taste.

### Step 3: all ratings, many rounds, and an honest score

Go through all ratings in a shuffled order, 100 times. Then measure the miss on ratings that the model never saw.

<py-cell id="s3-train" title="Step 3 · how many tastes?" uses="taste_table" needs="s2-step">
<script type="text/x-python" data-part="starter">
def fit(k, rounds=100, rent=0.05):
    m = new_model(k)
    for number in range(rounds):
        for u, i, stars in shuffled(TRAIN, 100 + number):
            sgd_step(m, u, i, stars, rent=rent)
    return m

def score(m, rows):
    return rmse(rows, ____)                 # a function of u and i that returns the model's guess

for k in (0, 1, 2, 5):
    m = fit(k)
    print(k, "tastes   learned from:", round(score(m, TRAIN), 2), "  held out:", round(score(m, HELD_OUT), 2))
</script>
<script type="text/x-python" data-part="solution">
def fit(k, rounds=100, rent=0.05):
    m = new_model(k)
    for number in range(rounds):
        for u, i, stars in shuffled(TRAIN, 100 + number):
            sgd_step(m, u, i, stars, rent=rent)
    return m

def score(m, rows):
    return rmse(rows, lambda u, i: predict(m, u, i))

for k in (0, 1, 2, 5):
    m = fit(k)
    print(k, "tastes   learned from:", round(score(m, TRAIN), 2), "  held out:", round(score(m, HELD_OUT), 2))
</script>
<script type="text/x-python" data-part="check">
_m = new_model(2, average=3.0)
_m["bu"][0] = 1.0
_m["p"][0] = [0.0, 0.0]
_s = score(_m, [(0, 0, 5)])
assert isinstance(_s, float), "score should return one number."
assert abs(_s - 1) < 1e-9, f"This user's guess is 3 + 1 = 4 and the rating is 5, so the miss is 1. Yours is {_s:.3f}. Pass a function: lambda u, i: predict(m, u, i)."
assert abs(score(_m, [(0, 0, 4), (0, 0, 2)]) - 2 ** 0.5) < 1e-9, "Score the rows that were passed in, all of them."
</script>
<div data-hint><code>rmse</code> will call your function with a user and a film. A <code>lambda</code> is enough.</div>
<div data-hint><code>lambda u, i: predict(m, u, i)</code></div>
</py-cell>

| Tastes | Miss on ratings it learned from | Miss on held-out ratings |
|---|---|---|
| 0 (habits only) | 0.69 | 0.75 |
| 1 | 0.46 | 0.55 |
| 2 | 0.28 | **0.40** |
| 5 | 0.21 | 0.43 |

Two tastes nearly halve the miss of 0.74. We planted two, and two is where the held-out score is best. More tastes keep lowering the first column and not the second. That is [overfitting](#/l/1-neural-networks/overfitting-and-splits).

One honest note: we picked the settings by looking at these held-out ratings, so 0.40 is slightly flattering. In real work, choose on a validation set and report on a third.

### Step 4: from guesses to a list

Nobody wants a predicted 4.7. They want five films, and not the ones they have seen.

<py-cell id="s4-top" title="Step 4 · the list" uses="taste_table" needs="s3-train">
<script type="text/x-python" data-part="starter">
def recommend(m, u, seen, n=5):
    fresh = [i for i in range(FILMS) if ____]                    # leave out what this user has rated
    return sorted(fresh, key=lambda i: ____, reverse=True)[:n]   # best guess first

m = fit(2)
for u in (7, 8):
    seen = {i for v, i, _ in TRAIN if v == u}
    print("user", u, "->", [(i, round(predict(m, u, i), 1)) for i in recommend(m, u, seen)])
</script>
<script type="text/x-python" data-part="solution">
def recommend(m, u, seen, n=5):
    fresh = [i for i in range(FILMS) if i not in seen]           # leave out what this user has rated
    return sorted(fresh, key=lambda i: predict(m, u, i), reverse=True)[:n]   # best guess first

m = fit(2)
for u in (7, 8):
    seen = {i for v, i, _ in TRAIN if v == u}
    print("user", u, "->", [(i, round(predict(m, u, i), 1)) for i in recommend(m, u, seen)])
</script>
<script type="text/x-python" data-part="check">
_m = new_model(1, average=3.0)
_m["bi"] = [i / 100 for i in range(FILMS)]
_m["p"][0], _m["p"][1] = [1.0], [-1.0]
_m["q"] = [[i / 10] for i in range(FILMS)]
_top = recommend(_m, 0, {39, 37}, 3)
assert not {39, 37} & set(_top), f"Films 39 and 37 were already rated, and your list is {_top}. Keep only films that are not in `seen`."
assert _top == [38, 36, 35], f"For this user the best unseen films are 38, 36 and 35. Yours: {_top}. Sort by the model's guess, predict(m, u, i)."
assert recommend(_m, 1, set(), 2) == [0, 1], "Another user has other tastes and gets another list. Sorting by the film's habit alone gives everybody the same one. Use predict(m, u, i)."
</script>
<div data-hint>The first gap is a test on <code>i</code> and <code>seen</code>. The second is the model's guess for this user and film <code>i</code>.</div>
<div data-hint><code>i not in seen</code> and <code>predict(m, u, i)</code></div>
</py-cell>

Some guesses are above 5. For ordering that does no harm. Cut them to the scale only when you show them.

## Break it

<break-it id="b1">

**Experiment 1: more tastes, no rent.** Ten tastes per user and film, and `rent` set to 0. That is 100 × 11 = 1,100 numbers for 720 ratings.

<predict-q id="b1-p" kind="choice">

Compared with two tastes and rent (0.28 on its own ratings, 0.40 held out), what happens?

- Both misses fall. More numbers describe people better
- <span data-correct>The miss on its own ratings falls, the held-out miss rises</span>
- Both rise, because the model is confused

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · 1,100 numbers for 720 ratings" uses="taste_table">
<script type="text/x-python" data-part="starter">
for k, rent in ((2, 0.05), (10, 0.05), (10, 0)):
    m = train(k, epochs=100, rent=rent)
    own = rmse(TRAIN, lambda u, i: predict(m, u, i))
    new = rmse(HELD_OUT, lambda u, i: predict(m, u, i))
    print(f"{k:2} tastes, rent {rent}: own ratings {own:.2f}, held out {new:.2f}")
</script>
</py-cell>

<div slot="why">

**0.06 on its own ratings, 0.57 held out.** It has more numbers than ratings, so it can store the ratings, noise included. A user with 12 ratings cannot fill 10 tastes with anything but accidents.

Rent helps: with 0.05 the same ten tastes reach 0.45. Fewer tastes help more here. Real tables are far emptier than ours, where 40% of the cells are filled, so this danger grows.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: only clicks.** Most products have no stars, only clicks. So turn every training rating of 4 or more into a click, a plain 1, and forget the rest. Train on the 316 ones.

To judge it, take later clicks from the held-out ratings. How often does a film the user clicked later get a higher score than one they never clicked? Always right is 1. A coin gets 0.5.

<predict-q id="b2-p" kind="choice">

The training miss drops to 0.003. How often is the order right?

- Close to 1. It has learned the clicks almost perfectly
- Around 0.8
- <span data-correct>About 0.5, like a coin</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · ones, then ones and zeros" uses="taste_table">
<script type="text/x-python" data-part="starter">
clicks = [(u, i) for u, i, stars in TRAIN if stars >= 4]
later = {(u, i) for u, i, stars in HELD_OUT if stars >= 4}
known = set(clicks)

def learn(zeros_per_click):
    roll, rows = dice(5), [(u, i, 1) for u, i in clicks]
    for u, _ in clicks:
        for _ in range(zeros_per_click):              # draw films this user never clicked
            film = int(roll() * FILMS)
            while (u, film) in known:
                film = int(roll() * FILMS)
            rows.append((u, film, 0))
    m = new_model(2, average=sum(r[2] for r in rows) / len(rows))
    for number in range(60):
        for u, i, target in shuffled(rows, 100 + number):
            sgd_step(m, u, i, target)
    return m, rows

def right_order(guess):
    wins = pairs = 0
    for u, i in later:
        for j in range(FILMS):
            if (u, j) not in known and (u, j) not in later:
                wins += guess(u, i) > guess(u, j)
                pairs += 1
    return wins / pairs

for zeros in (0, 2):
    m, rows = learn(zeros)
    new = [predict(m, u, i) for u in range(USERS) for i in range(FILMS) if (u, i) not in known]
    print(f"{zeros} zeros per click: miss {rmse(rows, lambda u, i: predict(m, u, i)):.3f},",
          f"unseen films score {min(new):.2f} to {max(new):.2f}, right order {right_order(lambda u, i: predict(m, u, i)):.2f}")

count = [sum(film == i for _, film in clicks) for i in range(FILMS)]
print("the most clicked film first: right order", round(right_order(lambda u, i: count[i] - i / 1000), 2))
</script>
</py-cell>

<div slot="why">

**0.49.** Every example says 1, so "always answer 1" is a perfect model, and training finds it. Unseen films all score between 0.98 and 1.02. Google's course puts it this way: "a matrix of all ones will have a minimal loss and produce a model that can't make effective recommendations".

The cure is to add films without a click as zeros: [[negative sampling|negative-sampling]]. With two per click, the training miss rises to 0.361 and the order is right 0.67 of the time. A worse loss, and a better product. Some of those zeros are wrong, because the user might have loved the film. As a crowd they still carry information.

Now the last line. **Showing everyone the most clicked films scores about 0.67 too.** On 316 clicks our model has not beaten a list that ignores the user. Always measure that list.

</div>
</break-it>

## In real models

**Two stages.** A large catalogue is too big to score with an expensive model on every request. So systems first find a short list of candidates cheaply, then rank those with a richer model. The [2016 paper on YouTube](https://research.google/pubs/deep-neural-networks-for-youtube-recommendations/) describes exactly this split: "a deep candidate generation model and then … a separate deep ranking model". If you build RAG, you know the shape: search, then [rerank](#/l/9-rag/reranking).

**Finding candidates is vector search.** The taste part is a dot product, so the best taste matches for a user are the nearest item vectors. Google's course says it is "a nearest neighbor problem". That is [brute-force search](#/l/9-rag/brute-force-search) for a small catalogue and an approximate index for a large one.

**Matrix factorisation or a network?**

| | Matrix factorisation | Two-tower network |
|---|---|---|
| Knows a user by | Their id: one learned row | Any features: history, country, time |
| A brand-new item | Has no row, so no vector | Gets a vector from its features |
| Training | Cheap | Dearer, and needs negatives |
| Use it as | The first real model, after averages and "most popular" | The next step, when new items or side information matter |

<figure class="hand-note">
<svg viewBox="0 0 340 120" role="img" aria-label="Baselines in order: most popular, then averages, then tastes. Beat each before the next.">
  <text x="12" y="38" font-size="19">most popular</text>
  <path class="ink" d="M122 32 L142 32 M134 26 L144 32 L134 38"/>
  <text x="152" y="38" font-size="19">averages</text>
  <path class="ink" d="M226 32 L246 32 M238 26 L248 32 L238 38"/>
  <text x="256" y="38" font-size="19">tastes</text>
  <path class="ink hl" d="M10 48 Q60 54 114 47"/>
  <text x="12" y="84" font-size="16" class="soft">beat each one before you build the next</text>
</svg>
</figure>

**What to do with this as an engineer**

1. Ship "most popular" first. Then averages, then factorisation. Keep each as a baseline and as a fallback.
2. Say what a missing cell means. "Not seen" and "seen and ignored" are different events, so log what you showed, not only what was clicked.
3. Split by time in real work: learn from the past, test on what came later. A random split lets the model peek at the future.
4. Judge lists with list metrics such as [recall@k](#/l/9-rag/retrieval-metrics), then with an [A/B test](#/l/11-evals/online-evals-and-ab-tests). A lower miss in stars does not prove a better list.

## Go deeper

### Where the nudges come from

For one rating, the price to lower is the squared miss plus the rent: `miss² + rent × (size of p)² + rent × (size of q)²`. Nudge one of the user's numbers, `a`. The guess changes by the film's number `b` in the same place, because the guess contains `a × b`. So the slope of the price is `-2 × miss × b + 2 × rent × a`. Step against it, let the learning rate absorb the 2, and you have the line in Step 2:

`a ← a + rate × (miss × b − rent × a)`

The paper gives the same rule, with γ for the rate and λ for the rent. It is a linear regression in which the inputs are being learned at the same time.

That makes a second method possible. Freeze the films, and every user is a plain regression with an exact answer. Then freeze the users and solve every film. Take turns until nothing moves. This is **alternating least squares (ALS)**. The paper says that gradient descent is "in general … easier and faster", and that ALS is favourable in two cases: when you can run it in parallel, since every user is solved independently, and when the data are clicks, where every empty cell counts and visiting them one by one "would not be practical".

### The numbers are not unique

Flip the sign of every user's first taste and of every film's first taste. No guess changes. Rotate both sets of lists together, and still nothing changes. So taste 1 has no fixed meaning, and two training runs give different lists with the same guesses, and the same offline score. Never compare a user vector from Monday's model with a film vector from Tuesday's. Publish both sides together, as one version.

In Play, one taste separated the three loud films from the three quiet ones. That reading is ours. The model only knows who agreed with whom.

### Somebody new

A new user has no row. This is the [[cold start|user-cold-start]] of recommenders, and has nothing to do with a server's cold start. What can you do in the first minute? Show popular items, and ask for a few ratings. Then use the ALS trick: keep all film vectors as they are, and solve for this one user. It is called folding in, and it needs no training run.

<py-cell id="d1-foldin" title="Exercise · fold in a new user" uses="taste_table">
<script type="text/x-python" data-part="starter">
old = [r for r in RATINGS if r[0] < 50]                  # users 50 to 59 are strangers to this model
m = new_model(2, average=sum(r[2] for r in old) / len(old))
for number in range(100):
    for u, i, stars in shuffled(old, 100 + number):
        sgd_step(m, u, i, stars)

def fold_in(m, rows, rent=1.0):
    """[habit, taste 1, taste 2] of a new user, by least squares."""
    inputs = [[1, *m["q"][i]] for _, i, _ in rows]       # the 1 is the column for the habit
    targets = [____ for _, i, stars in rows]             # what is left for the user to explain
    n = len(m["q"][0]) + 1
    table = [[sum(x[a] * x[b] for x in inputs) + (rent if a == b else 0) for b in range(n)] for a in range(n)]
    return solve(table, [sum(x[a] * t for x, t in zip(inputs, targets)) for a in range(n)])

for known in (0, 1, 3, 5, 8):
    squares = []
    for u in range(50, 60):
        mine = [r for r in RATINGS if r[0] == u]
        w = fold_in(m, mine[:known])
        for _, i, stars in mine[8:]:                     # always the same 8 later ratings
            squares.append((stars - m["average"] - m["bi"][i] - dot(w, [1, *m["q"][i]])) ** 2)
    print(known, "ratings known: miss", round((sum(squares) / len(squares)) ** 0.5, 2))
</script>
<script type="text/x-python" data-part="solution">
old = [r for r in RATINGS if r[0] < 50]                  # users 50 to 59 are strangers to this model
m = new_model(2, average=sum(r[2] for r in old) / len(old))
for number in range(100):
    for u, i, stars in shuffled(old, 100 + number):
        sgd_step(m, u, i, stars)

def fold_in(m, rows, rent=1.0):
    """[habit, taste 1, taste 2] of a new user, by least squares."""
    inputs = [[1, *m["q"][i]] for _, i, _ in rows]       # the 1 is the column for the habit
    targets = [stars - m["average"] - m["bi"][i] for _, i, stars in rows]
    n = len(m["q"][0]) + 1
    table = [[sum(x[a] * x[b] for x in inputs) + (rent if a == b else 0) for b in range(n)] for a in range(n)]
    return solve(table, [sum(x[a] * t for x, t in zip(inputs, targets)) for a in range(n)])

for known in (0, 1, 3, 5, 8):
    squares = []
    for u in range(50, 60):
        mine = [r for r in RATINGS if r[0] == u]
        w = fold_in(m, mine[:known])
        for _, i, stars in mine[8:]:                     # always the same 8 later ratings
            squares.append((stars - m["average"] - m["bi"][i] - dot(w, [1, *m["q"][i]])) ** 2)
    print(known, "ratings known: miss", round((sum(squares) / len(squares)) ** 0.5, 2))
</script>
<script type="text/x-python" data-part="check">
_m = {"average": 3.0, "bi": [1.0, 0.0], "bu": [], "p": [], "q": [[0.0], [2.0]]}
_w = fold_in(_m, [(0, 0, 5)], rent=1.0)
assert abs(_w[0] - 2.5) > 1e-6, "You gave the user all of the stars to explain. The average and the film's habit already explain a part."
assert abs(_w[0] - 1.0) > 1e-6, "The average is gone, but this film is liked by everybody: its habit m['bi'][i] must go too. Otherwise a new user looks generous because they rated a good film."
assert abs(_w[0] - 0.5) < 1e-6, f"One rating of 5, an average of 3 and a film habit of 1 leave 1 star. Shared with a rent of 1, the user's habit is 0.5. Yours is {_w[0]:.3f}."
</script>
<div data-hint>The guess is average + film's habit + user's habit + match. Which parts are known before we meet the user?</div>
<div data-hint><code>stars - m["average"] - m["bi"][i]</code></div>
</py-cell>

With nothing known, the guess is the average plus the film's habit, and the miss is 0.73. One rating does not help (0.74), three help a little (0.67), five a lot (0.52), and eight bring it to 0.43. That is ten made-up users, so read the direction and not the digits.

A new **film** is harder, because it needs people to rate it, and nobody is shown it. Its features have to speak for it. That leads to the next design.

### Two towers, in outline

A two-tower model replaces the rows of the table with two networks. The user tower reads what you know about the user and writes a vector. The item tower reads what you know about the item and writes a vector of the same size. The score is still their dot product.

<figure class="hand-note">
<svg viewBox="0 0 340 210" role="img" aria-label="Two towers. User features go through the user tower, item features through the item tower. Their two vectors meet in one dot product. The item vectors are computed ahead of time and kept in an index.">
  <text x="16" y="196" font-size="15" class="soft">history, country</text>
  <path class="ink" d="M36 172 H126 L112 104 H50 Z"/>
  <text x="62" y="146" font-size="17">user</text>
  <text x="196" y="196" font-size="15" class="soft">title, length, topic</text>
  <path class="ink" d="M206 172 H296 L282 104 H220 Z"/>
  <text x="230" y="146" font-size="17">item</text>
  <path class="ink" d="M82 100 L150 58 M242 100 L176 58"/>
  <text x="112" y="44" font-size="19">dot product</text>
  <path class="ink hl" d="M110 52 Q160 57 210 51"/>
  <text x="246" y="74" font-size="14" class="soft">ahead of time,</text>
  <text x="246" y="91" font-size="14" class="soft">in an index</text>
</svg>
</figure>

The towers never see each other's input before the end, and that is the point. All item vectors can be computed ahead and put in an index. At request time you run one tower, once, and search. It is the design of a [[bi-encoder]] in text search. The price is the same too: the model cannot notice that *this* user and *this* item interact in a special way. That is left to the ranking stage.

**Training.** Each logged click is a pair that belongs together. Take a batch of pairs. For each user, the clicked item should win a [[softmax]] against the other items in the batch, which serve as free negatives. Google describes such a system for YouTube, used to find candidates "from a corpus of tens of millions videos". We trained none here.

**The unfair negative.** Popular items are clicked often, so they appear in many batches, always as somebody else's negative. The model learns to push them down for being popular. The paper's fix is one subtraction before the softmax: `score − log(how often this item turns up in a batch)`.

<py-cell id="d2-logq" title="Exercise · correct for popularity" uses="taste_table">
<script type="text/x-python" data-part="starter">
import math

def batch_shares(scores, how_often):
    """Softmax over the items of one batch, after the correction."""
    fair = [____ for s, q in zip(scores, how_often)]
    raw = [math.exp(s) for s in fair]
    return [r / sum(raw) for r in raw]

scores = [2.0, 2.0, 2.0]                  # the clicked item, a hit, and a rare item. The model likes all three equally
print("no correction:", show(batch_shares(scores, [1, 1, 1])))
print("corrected:    ", show(batch_shares(scores, [0.01, 0.5, 0.01])))      # the hit is in half of all batches
</script>
<script type="text/x-python" data-part="solution">
import math

def batch_shares(scores, how_often):
    """Softmax over the items of one batch, after the correction."""
    fair = [s - math.log(q) for s, q in zip(scores, how_often)]
    raw = [math.exp(s) for s in fair]
    return [r / sum(raw) for r in raw]

scores = [2.0, 2.0, 2.0]                  # the clicked item, a hit, and a rare item. The model likes all three equally
print("no correction:", show(batch_shares(scores, [1, 1, 1])))
print("corrected:    ", show(batch_shares(scores, [0.01, 0.5, 0.01])))      # the hit is in half of all batches
</script>
<script type="text/x-python" data-part="check">
_s = batch_shares([2.0, 2.0, 2.0], [0.01, 0.5, 0.01])
assert not abs(_s[1] - 0.96) < 0.01, "The popular item now takes nearly all of the share, so it is punished even harder. Subtract the log, do not add it."
assert not abs(_s[1] - 0.234) < 0.01, "You subtracted the frequency itself. The correction is its logarithm: s - math.log(q)."
assert abs(_s[0] - 0.495) < 0.001 and abs(_s[1] - 0.0099) < 0.001, f"Expected about [0.5, 0.01, 0.5]. Yours: {show(_s, 3)}. Use s - math.log(q)."
</script>
<div data-hint>The formula stands in the paragraph above. <code>math.log</code> is the natural logarithm.</div>
<div data-hint><code>s - math.log(q)</code></div>
</py-cell>

In the batch, the size of an item's share is the size of the push downwards. Without the correction the hit is pushed as hard as the rare item, **and** fifty times as often. With it, each push on the hit is fifty times weaker (0.01 against 0.5), so over many batches the two are treated alike. At serving time you use the plain score.

### The system feeds itself

A recommender chooses what people see, people click on what they see, and the clicks become training data. An item that was never shown has no clicks and stays unshown. Your logs then describe your last model as much as your users. Three habits help: log every impression with its position, keep a small share of traffic for items the model would not have chosen, and compare versions with an A/B test, because old logs favour the model that made them.

### Common bugs

| Symptom | Usual cause | How to check |
|---|---|---|
| Great loss, silly lists | Trained on positives only | Look at scores of unseen items: are they all alike? |
| Everybody gets the same list | Only the habits were learned, or tastes started at exactly 0 | Compare the lists of two very different users |
| Offline great, online flat | A random split saw the future; old logs favour the old model; only stars were judged | Split by time; A/B test; list metrics |
| Lists full of things already bought | No filter on seen items | Add the filter after scoring, and test it |
| Nonsense after a release | User vectors of one version met item vectors of another | One version number for both sides |

If all tastes start at exactly 0, each nudge is the miss times 0, and nothing ever moves. That is why `new_model` starts from small random numbers.

### Harder exercises

1. Split off a validation set from `TRAIN`, choose the number of tastes and the rent on it, and only then score `HELD_OUT`. Is it still near 0.40?
2. In Experiment 2, try 1, 4 and 8 zeros per click. What does the training miss do, and what does the order do?
3. Build a hybrid: "most clicked" for users with fewer than 5 clicks, the model for the rest. When does it beat both?

### Interview questions

**Explain matrix factorisation to a backend engineer.**
Every user and every item gets a short vector. The predicted rating is an average, plus a user offset, plus an item offset, plus the dot product of the two vectors. The vectors are fitted by gradient descent to the known cells only, with a penalty on their size.

**You have only clicks. What changes?**
A click is a positive without a matching negative, so I add sampled unseen items as weak negatives, and judge the order of lists rather than the error in stars. I also log impressions, so that "shown and ignored" can be told from "never shown".

**Design recommendations for 50 million items.**
Two stages. Candidates from a two-tower model and an approximate nearest-neighbour index, plus popular and recent items. Then a ranking model on a few hundred of them, then filters and business rules. Fallback: the popular list. Measure recall of the first stage, order of the second, and an A/B test for the whole.

**How do you handle a new user and a new item?**
User: popular items, a few questions, then fold in after a handful of actions. Item: a vector from its features, and a reserved share of impressions so that it can earn clicks.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A rating is guessed as a sum of four parts. Name them, and say which one is personal taste.

<div slot="answer">

The average, the user's habit, the item's habit, and the dot product of the user's and the item's tastes. Only the last is taste. A model must beat the first three.

</div>
</recall-q>
<recall-q id="r2">

A model trained only on clicks reaches a loss of nearly 0 and recommends like a coin. Why, and what is the cure?

<div slot="answer">

Every example says 1, so answering 1 to everything is perfect. Add unseen items as zeros (negative sampling), and compare against the most popular list.

</div>
</recall-q>
<recall-q id="r3">

Why can a two-tower model search millions of items quickly, and what does it give up?

<div slot="answer">

The item vectors do not depend on the user, so they are computed ahead and kept in a nearest-neighbour index. One run of the user tower and one search are enough. It gives up seeing user and item together, so a ranking stage follows.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="koren-matrix-factorization-2009,google-recsys-course,yi-two-tower-2019,youtube-recommendations-2016"></res-list>
