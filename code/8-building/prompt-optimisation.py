"""Automatic prompt optimisation. A search over prompt edits, and the three ways it misleads.

Run:  python prompt-optimisation.py          no key needed, nothing is sent anywhere

Needs only the Python standard library and code/_lib/optimiser_runs.py from this repository.

The idea: an optimiser is a loop. It proposes a change to a prompt, scores the changed prompt on
labelled inputs with a metric, and keeps the change if the score went up. Three things follow
from that and none of them depends on the model:
  - it optimises the metric and nothing else, so the metric is the real specification;
  - the best of many scores on one set is too high, so a set it never saw has to judge the winner;
  - a small set can only show large differences, so count disagreements before believing a gain.

What is real here. The replies in optimiser_runs.py are a RECORDING of a small open model,
SmolLM2-1.7B-Instruct, run on GitHub Actions machines with greedy decoding. Every prompt the
search can reach (a base prompt and four edits, each on or off: 16 prompts) was recorded on all
36 alerts, so this file computes every search and every score from real replies and runs no model.
The plan (the split, the metrics, the rules for conclusions) was written before the first run.

Two sets. DEV (18 alerts) is what a search may score on. HELD (18 alerts) is opened for the
winner only. They were recorded in two runs, on two different processors. The second run repeated one
prompt on the 18 DEV alerts and all 18 replies were identical: one-word replies of one prompt, so a
narrow check. Two prompts are always compared inside one set.

The steps. The lesson builds 1 to 4 in Code along:
  1. the metric: the specification as a function
  2. score one prompt on a set, and count the calls
  3. the search: hill climbing over the four edits
  4. the held-out set and the sign test
  5. two experiments: a looser metric, and a dev set of six
  6. Go deeper: all 16 prompts, the best of k equal prompts, a cost metric, DSPy's budget formula, money
"""

import random
import sys
from collections import Counter
from math import comb, log2
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from optimiser_runs import DEV, HAND_RUNS, HELD, MODEL, RUNS, clean, contains, edits_of, first_word, name, prompt, reply

# ----- 1. the metric --------------------------------------------------------------------------------


def exact(reply_text, label):
    """The code after the model looks the whole reply up in a table of three words. So must the metric."""
    word = reply_text.strip().lower()
    if word.endswith("."):
        word = word[:-1]
    return word == label


# ----- 2. score a prompt ----------------------------------------------------------------------------


def score(mask, alerts, metric=exact):
    """Right answers of prompt `mask` on `alerts`. In a real optimiser each alert is one model call."""
    right = 0
    for alert in alerts:
        said = reply(mask, alert["id"])
        right += metric(said, alert["label"])
    return right


# ----- 3. the search --------------------------------------------------------------------------------


def hill_climb(alerts, metric=exact):
    """Add one edit at a time. Keep the best proposal only when it is strictly better."""
    current = 0
    best = score(current, alerts, metric)
    path, tried = [(current, best)], [current]
    while True:
        proposals = [current | bit for bit in (1, 2, 4, 8) if not current & bit]
        if not proposals:
            break
        scored = [(score(mask, alerts, metric), mask) for mask in proposals]
        tried += proposals
        top_score, top = max(scored, key=lambda pair: (pair[0], -pair[1]))      # a tie goes to the lower mask
        if top_score <= best:              # with <, an edit that adds nothing would be kept and the prompt would grow
            break
        current, best = top, top_score
        path.append((current, best))
    return {"winner": current, "score": best, "path": path, "tried": tried, "calls": len(tried) * len(alerts)}


def search_all(alerts, metric=exact):
    """Score all 16. A tie goes to the prompt with fewer edits, then to the lower mask."""
    scored = {mask: score(mask, alerts, metric) for mask in range(16)}
    winner = max(scored, key=lambda m: (scored[m], -len(edits_of(m)), -m))
    return {"winner": winner, "score": scored[winner], "tried": list(range(16)), "calls": 16 * len(alerts)}


# ----- 4. the held-out set and the sign test --------------------------------------------------------


def flips(a, b, alerts, metric=exact):
    """(w, l): alerts only prompt a gets right, and alerts only prompt b gets right."""
    w = l = 0
    for alert in alerts:
        a_right = metric(reply(a, alert["id"]), alert["label"])
        b_right = metric(reply(b, alert["id"]), alert["label"])
        w += a_right and not b_right
        l += b_right and not a_right
    return w, l


def sign_p(w, l):
    """How often a fair coin splits w + l tosses at least this unevenly, in either direction."""
    n = w + l
    if n == 0:
        return 1.0
    tail = sum(comb(n, k) for k in range(max(w, l), n + 1))
    return min(1.0, 2 * tail / 2 ** n)


def flips_fixed(mask, word, alerts, metric=exact):
    """The same count against a program that prints `word` for every alert and calls no model."""
    mine = [metric(reply(mask, a["id"]), a["label"]) for a in alerts]
    fixed = [a["label"] == word for a in alerts]
    return sum(m and not f for m, f in zip(mine, fixed)), sum(f and not m for m, f in zip(mine, fixed))


def verdict(a, b, alerts):
    w, l = flips(a, b, alerts)
    p = sign_p(w, l)
    return f"{w} to {l}, p = {p:.3f}, {'real' if p < 0.05 else 'within noise'}"


# ----- 6. helpers for Go deeper ---------------------------------------------------------------------


def best_of(k, n, p, rng):
    """k equally good prompts, each scored on n inputs: the best score, as a share of n."""
    return max(sum(rng.random() < p for _ in range(n)) for _ in range(k)) / n


def cost(reply_text, label):
    """A missed page costs 5, a false page 2, any other mistake 1."""
    said = clean(reply_text)
    if said == label:
        return 0
    if label == "page":
        return 5
    if said == "page":
        return 2
    return 1


def total_cost(mask, alerts):
    return sum(cost(reply(mask, a["id"]), a["label"]) for a in alerts)


def auto_budget(num_preds, num_candidates, valset_size, minibatch_size=35, full_eval_steps=5):
    """The arithmetic of GEPA.auto_budget in dspy/teleprompt/gepa/gepa.py, read on 25 December 2026, with names
    shortened. Arithmetic only: DSPy is not run."""
    N = int(max(2 * (num_preds * 2) * log2(num_candidates), 1.5 * num_candidates))
    total = valset_size + num_candidates * 5 + N * minibatch_size
    if N == 0:
        return total
    return total + ((N + 1) // full_eval_steps + 1 + (1 if N < full_eval_steps else 0)) * valset_size


def small_dev(n, draws=200, seed=7):
    """Search on `draws` random subsets of DEV of size n. Mean share right of the winner on its subset and on HELD."""
    rng = random.Random(seed)
    dev_share, held_share, winners = [], [], Counter()
    for _ in range(draws):
        some = rng.sample(DEV, n)
        found = search_all(some)
        winners[name(found["winner"])] += 1
        dev_share.append(found["score"] / n)
        held_share.append(score(found["winner"], HELD) / len(HELD))
    return sum(dev_share) / draws, sum(held_share) / draws, winners


def main():
    assert len(DEV) == 18 and len(HELD) == 18 and not {a["text"] for a in DEV} & {a["text"] for a in HELD}
    assert sorted(RUNS) == list(range(16)) and all(len(RUNS[m]) == 36 for m in RUNS), "the recording is incomplete"
    print(f"Recording: {MODEL['name']}, {MODEL['settings']}. Not Claude or GPT.\n")

    print("1. The metric")
    assert exact(" Ticket.\n", "ticket") and not exact("page the on-call engineer", "page")
    assert contains("This is not a page, it is a ticket.", "page")          # the loose metric accepts the opposite
    for alert in DEV[:2]:
        said = reply(0, alert["id"])
        print(f"   base prompt, {alert['label']:6}: {said!r} -> {exact(said, alert['label'])}")

    print("\n2. Each edit alone, on DEV")
    for mask in (0, 1, 2, 4, 8):
        print(f"   {name(mask):9} {score(mask, DEV):2} of {len(DEV)}")
    print("   that was", 5 * len(DEV), "calls")

    print("\n3. The search")
    found = hill_climb(DEV)
    winner = found["winner"]
    for mask, right in found["path"]:
        print(f"   {right:2} of {len(DEV)}  {name(mask)}")
    everything = search_all(DEV)
    print(f"   hill climb: {len(found['tried'])} prompts, {found['calls']} calls. All 16: {everything['calls']} calls,"
          f" winner {name(everything['winner'])} with {everything['score']}")
    assert found["calls"] == len(found["tried"]) * 18 <= 198 and everything["calls"] == 288
    same = hill_climb(DEV[:5], lambda said, label: True)
    assert same["winner"] == 0 and same["calls"] == 25                       # no edit earns its place: stop at once

    print("\n4. The held-out set")
    assert [round(sign_p(w, l), 4) for w, l in ((5, 0), (6, 0), (7, 1), (8, 1), (4, 1))] == [0.0625, 0.0312, 0.0703, 0.0391, 0.375]
    for label, alerts in (("dev ", DEV), ("held", HELD)):
        for mask in (winner, everything["winner"]):
            w, l = flips_fixed(mask, "ticket", alerts)
            print(f"   {label} base {score(0, alerts):2}  {name(mask):22} {score(mask, alerts):2}  against base: {verdict(mask, 0, alerts)}"
                  f"  | against always 'ticket': {w} to {l}, p = {sign_p(w, l):.3f}")
    # The numbers the lesson quotes. They belong to this recording: another model or another machine may give others.
    assert (winner, everything["winner"]) == (8, 14)
    assert [score(m, a) for m in (8, 14) for a in (DEV, HELD)] == [6, 6, 8, 7]
    assert [flips(m, 0, HELD) for m in (8, 14)] == [(6, 0), (7, 0)]
    assert [flips_fixed(m, "ticket", HELD) for m in (8, 14)] == [(0, 0), (1, 0)]
    cut = [sum(not RUNS[m][a["id"]]["ended"] for m in range(16) for a in s) for s in (DEV, HELD)]
    assert cut == [67, 70], cut
    print(f"   replies cut at 12 tokens: {cut[0]} of 288 on DEV, {cut[1]} of 288 on HELD")

    print("\n5a. A looser metric")
    loose = hill_climb(DEV, contains)
    assert (loose["winner"], loose["score"], score(2, HELD), score(8, DEV, contains)) == (2, 8, 0, 7)
    for metric in (exact, first_word, contains):
        f = hill_climb(DEV, metric)
        print(f"   searched with {metric.__name__:10} -> {name(f['winner']):28} dev {f['score']:2} by its own metric,"
              f" held-out by exact {score(f['winner'], HELD):2}")

    print("\n5b. A small dev set (200 random subsets of DEV, all 16 prompts scored on each)")
    gaps = [score(m, DEV) / 18 - score(m, HELD) / 18 for m in range(16)]
    print(f"   with no selection, a prompt's DEV share minus its HELD share averages {100 * sum(gaps) / 16:+.0f} points")
    for n in (6, 12, 18):
        dev_share, held_share, winners = small_dev(n, draws=200 if n < 18 else 1)
        print(f"   n = {n:2}: winner {100 * dev_share:.0f}% on its own alerts, {100 * held_share:.0f}% on held-out,"
              f" {len(winners)} different winners")
        assert (round(100 * dev_share), round(100 * held_share), len(winners)) == {6: (54, 40, 7), 12: (48, 45, 7), 18: (44, 39, 1)}[n]

    print("\n6. Go deeper")
    print(f"   {'prompt':30} exact first contains  tokens in")
    for mask in range(16):
        tokens = sum(RUNS[mask][a["id"]]["input"] for a in DEV) / len(DEV)
        print(f"   {name(mask):30} {score(mask, DEV):5} {score(mask, DEV, first_word):5} {score(mask, DEV, contains):8} {tokens:10.0f}")
    close = [m for m in range(16) if sign_p(*flips(everything["winner"], m, DEV)) >= 0.05]
    print(f"   prompts the sign test cannot tell from the DEV winner, on DEV: {len(close)} of 16")

    rng = random.Random(3)
    curse = [round(100 * sum(best_of(k, 18, 0.6, rng) for _ in range(2000)) / 2000) for k in (1, 4, 16, 64)]
    print("   best of 1, 4, 16, 64 equally good prompts (each truly 60%), on 18 inputs:", curse)
    assert curse == [60, 72, 80, 85], curse

    cheapest = min(range(16), key=lambda m: (total_cost(m, DEV), len(edits_of(m)), m))
    assert cheapest == 7 and [total_cost(m, a) for m in (7, 14) for a in (DEV, HELD)] == [25, 15, 34, 35]
    for who, mask in (("cheapest", cheapest), ("most right", everything["winner"])):
        print(f"   {who:10} on dev: {name(mask):28} right {score(mask, DEV):2} cost {total_cost(mask, DEV):2}"
              f" | held-out right {score(mask, HELD):2} cost {total_cost(mask, HELD):2}")

    budgets = {k: auto_budget(2, n, 100) for k, n in (("light", 6), ("medium", 12), ("heavy", 18))}
    assert budgets == {"light": 1330, "medium": 1740, "heavy": 2045}, budgets    # the three numbers in DSPy's documentation
    ours = {k: auto_budget(1, n, 18) for k, n in (("light", 6), ("medium", 12), ("heavy", 18))}
    assert ours == {"light": 452, "medium": 780, "heavy": 1161}, ours
    print("   GEPA's presets would allow", ours, "scored replies for 1 prompt and 18 validation alerts; all 16 here: 288")

    tokens_in = sum(RUNS[m][a["id"]]["input"] for m in range(16) for a in DEV)
    tokens_out = sum(RUNS[m][a["id"]]["output"] for m in range(16) for a in DEV)
    dollars = (tokens_in * 0.10 + tokens_out * 0.50) / 1_000_000          # Claude Haiku 5.5 list price, read 2026-12-25
    print(f"   the whole search: {tokens_in:,} tokens in, {tokens_out:,} out, ${dollars:.4f} at $0.10 / $0.50 per million")

    if HAND_RUNS:
        hand = lambda alerts: sum(exact(HAND_RUNS[a["id"]]["reply"], a["label"]) for a in alerts)
        print(f"   the hand-written prompt: {hand(DEV)} of 18 on DEV, {hand(HELD)} of 18 on HELD")

    # The whole of the user message for the search's winner, on the first held-out alert.
    print("\nThe winner's prompt:\n" + "\n".join("   " + line for line in prompt(winner, HELD[0]["text"])[-1]["content"].splitlines()))


if __name__ == "__main__":
    main()
