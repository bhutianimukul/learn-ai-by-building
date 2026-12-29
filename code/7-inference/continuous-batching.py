"""Continuous batching: who sits in the batch, decided once per batch or before every pass.

Run:  python continuous-batching.py

No key needed, nothing is sent anywhere. Standard library only. The traffic is made up, and the time of a pass is a
best-case calculation from published figures (two_phases.py). The small GPT has random weights and writes nonsense.

  1. the same eight requests, static and continuous
  2. a small GPT served with two seats: same answers as alone
  3. a seat whose cache was not emptied
  4. the wait for the first token, simulated
  5. equal answer lengths: nothing to win
  6. a burst with a longer and longer tail
  7. a token budget for each pass
  8. reserve memory, or grow and throw out
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from seat_sim import ANSWERS, busy, chats, continuous_passes, middle, simulate, static_passes
from small_gpt import best, cache_length, decode, encode, forward, make_gpt, new_cache
from two_phases import pass_ms


def close(a, b, by):
    assert abs(a - b) <= by, (a, b)


print("1. eight requests, three seats")
for schedule, want, share in ((static_passes, 20, 0.53), (continuous_passes, 13, 0.82)):
    passes = schedule(ANSWERS, 3)
    print(f"   {schedule.__name__:18} {len(passes)} passes, {busy(passes):.0%} busy:", *passes)
    assert len(passes) == want
    close(busy(passes), share, 0.005)
for long, a, b in ((1, 14, 9), (16, 27, 16)):
    assert (len(static_passes({**ANSWERS, "B": long}, 3)), len(continuous_passes({**ANSWERS, "B": long}, 3))) == (a, b)
by_length = dict(sorted(ANSWERS.items(), key=lambda item: -item[1]))
assert (len(static_passes(by_length, 3)), len(continuous_passes(by_length, 3))) == (14, 11)
eight = static_passes({**{name: 20 for name in "ABCDEFG"}, "H": 500}, 8)
assert len(eight) == 500 and round(busy(eight), 4) == 0.16

gpt = make_gpt()
CHATS = [("the cat slept", 3), ("where is my order", 9), ("hello", 5), ("the dog did not", 4), ("why", 6)]


def serve(chats, seats, clean=True):
    """Returns the answers, and how many tokens each guest found in the cache of its seat."""
    queue, answers, found = list(range(len(chats))), [[] for _ in chats], {}
    taken, caches = [None] * seats, [new_cache(gpt) for _ in range(seats)]
    while queue or any(i is not None for i in taken):
        for s in range(seats):
            if taken[s] is None and queue:
                taken[s] = queue.pop(0)
                if clean:
                    caches[s] = new_cache(gpt)
                found[taken[s]] = cache_length(caches[s])
        for s, i in enumerate(taken):
            if i is not None:
                feed = answers[i][-1:] or encode(chats[i][0])
                answers[i].append(best(forward(gpt, feed, caches[s])))
                if len(answers[i]) == chats[i][1]:
                    taken[s] = None
    return [decode(a) for a in answers], [found[i] for i in range(len(chats))]


print("2. a small GPT with two seats")
together, _ = serve(CHATS, 2)
alone = [serve([chat], 1)[0][0] for chat in CHATS]
print("   together:", together)
assert together == alone == ["rch", "ccfivp,cp", "ccp,h", "cc,c", "hi,chr"]

print("3. the seat is not emptied")
dirty, found = serve(CHATS, 2, clean=False)
print("   answers: ", dirty, "found in the seat:", found)
assert dirty[:2] == alone[:2] and all(a != b for a, b in zip(dirty[2:], alone[2:]))
assert dirty[2] == "rcp,c" and found == [0, 0, 15, 24, 25]
assert serve(CHATS, 5, clean=False)[0] == alone              # as many seats as requests: the bug is invisible

print("4. the wait for the first token (simulation, 32 seats)")
for rate, policy, typical, worst in ((5, "static", 846, 3277), (5, "continuous", 10, 18), (20, "static", 5546, 8899), (20, "continuous", 10, 20)):
    first, _ = simulate(chats(300, rate), 32, policy)
    print(f"   {rate:2} a second, {policy:10}: {middle(first):6,.0f} ms, worst {max(first):6,.0f} ms")
    close(middle(first), typical, 0.5)
    close(max(first), worst, 0.5)

print("5. equal answers")
equal = {name: 4 for name in "ABCDEFGHI"}
mixed = {**equal, "A": 1, "B": 12}
for answers, a, b in ((equal, 12, 12), (mixed, 20, 16)):
    got = len(static_passes(answers, 3)), len(continuous_passes(answers, 3))
    print("   static and continuous:", *got)
    assert got == (a, b)

print("6. a burst of 1,000 requests")
for longest, want in ((32, 1.5), (128, 1.9), (512, 3.0), (1536, 3.3)):
    traffic = chats(1000, longest=longest)
    gain = simulate(traffic, 32, "static")[1] / simulate(traffic, 32)[1]
    print(f"   answers up to {longest:5}: {gain:.1f} times")
    close(gain, want, 0.05)
close(sum(1 / k for k in range(1, 9)), 2.72, 0.005)
close(sum(1 / k for k in range(1, 33)), 4.06, 0.005)


def with_budget(prompts, budget, writers=40):
    waiting, clock, longest, first = dict(prompts), 0, 0, {}
    while waiting:
        room, pieces = budget - writers, {}
        for name, left in waiting.items():
            if min(left, room):
                pieces[name] = min(left, room)
            room -= min(left, room)
        ms = pass_ms(writers + sum(pieces.values()))
        clock, longest = clock + ms, max(longest, ms)
        for name, piece in pieces.items():
            waiting[name] -= piece
            if waiting[name] == 0:
                del waiting[name]
                first[name], writers = clock, writers + 1
    return first, longest


print("7. a budget for each pass")
for budget, long, short, pause in ((10000, 122.0, 122.0, 122.0), (2048, 119.8, 124.4, 30.0), (512, 127.3, 132.0, 7.5), (64, 1444.0, 1500.2, 4.3)):
    first, longest = with_budget({"long": 8000, "short": 300}, budget)
    print(f"   {budget:6,}: long {first['long']:7,.1f} ms, short {first['short']:7,.1f} ms, pause {longest:5.1f} ms")
    for got, want in ((first["long"], long), (first["short"], short), (longest, pause)):
        close(got, want, 0.06)
first, _ = with_budget({"short": 300, "long": 8000}, 512)
close(first["short"], 7.5, 0.05)
close(first["long"], 132.2, 0.05)


def with_memory(requests, room, reserve, longest=1536):
    written, queue, seated = [0] * len(requests), list(range(len(requests))), []
    passes = most = again = 0

    def cost(i):
        return requests[i][0] + (longest if reserve else written[i] + 1)

    while queue or seated:
        while sum(map(cost, seated)) > room:
            victim = seated.pop()
            queue.insert(0, victim)
            again += requests[victim][0] + written[victim]
        while queue and sum(map(cost, seated)) + cost(queue[0]) <= room:
            seated.append(queue.pop(0))
        most, passes = max(most, len(seated)), passes + 1
        for i in seated:
            written[i] += 1
        seated = [i for i in seated if written[i] < requests[i][1]]
    return passes, most, again


print("8. 14,000 tokens of cache for 200 requests")
requests = [(prompt, answer) for _, prompt, answer in chats(200)]
for reserve, want in ((True, (4781, 6, 0)), (False, (1487, 27, 19778))):
    got = with_memory(requests, 14_000, reserve)
    print(f"   {'reserve' if reserve else 'grow':8} {got[0]:5,} passes, at most {got[1]:2} seats, {got[2]:6,} tokens read again")
    assert got == want
print("all checks passed")
