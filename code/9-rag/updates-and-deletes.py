"""Delete, repair and rebuild in a graph index: ten nights of changes, and what is left of recall.

    python code/9-rag/updates-and-deletes.py        (about 20 seconds)

400 invented notes with two numbers each, and a graph with one layer (code/_lib/churn.py). No model, no database.
The random numbers are always the same. Standard library only.
"""
import sys
from bisect import insort
from heapq import heappop, heappush
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from churn import (MAX_LINKS, TOPICS, Index, World, add, choose_links, cut, distance, exact, just_cut, lost, only_mark,
                   rebuild, score, show, ten_nights, walk, work)


# Step 1: a tombstone. Dead notes are roads, not answers
def delete(index, note):
    index.dead.add(note)


def search(index, place, ef=10):
    first = (distance(place, index.places[index.start]), index.start)
    seen, todo = {index.start}, [first]
    best = [] if index.start in index.dead else [first]
    while todo:
        far, here = heappop(todo)
        if len(best) == ef and far > best[-1][0]:
            break
        for n in index.links[here]:
            if n not in seen:
                seen.add(n)
                d = distance(place, index.places[n])
                if len(best) < ef or d < best[-1][0]:
                    heappush(todo, (d, n))
                    if n not in index.dead:
                        insort(best, (d, n))
                        del best[ef:]
    return [n for _, n in best], len(seen)


# Step 2: is anything missing?
def recall(index, places, search):
    found = sum(len(set(exact(index, place)) & set(search(index, place)[0][:5])) for place in places)
    return found / (5 * len(places))


# Step 3: new links for the hurt ones, then remove
def repair(index):
    hurt = [n for n in index.living() if any(other in index.dead for other in index.links[n])]
    for n in hurt:
        near = walk(index, index.places[n], 30)[0]
        kept = [other for other in index.links[n] if other not in index.dead]
        index.links[n] = choose_links(index, index.places[n], (set(near) | set(kept)) - {n})
        for other in index.links[n]:
            if n not in index.links[other] and len(index.links[other]) < MAX_LINKS:
                index.links[other].append(n)
    cut(index, set(index.dead))
    return index


# Step 4: build new when enough is dead
def rebuild_above(limit):
    def clean(index):
        return index if len(index.dead) <= limit * len(index.places) else rebuild(index)
    return clean


# Experiment 2: 80 notes get a new vector
def edit(in_place):
    world = World()
    index = world.first_index()
    edited, new = world.night(index)
    names = edited if in_place else list(new)
    for old, name, place in zip(edited, names, new.values()):
        if in_place:
            index.places[old] = place
        else:
            index.dead.add(old)
            add(index, name, place)
    return sum(name in walk(index, place)[0][:5] for name, place in zip(names, new.values())), score(index, walk, world.tests)[0]


# Go deeper: one night with few or many deletions
def one_night(count):
    spent = []
    for clean in (repair, rebuild):
        world = World()
        index = world.first_index()
        index.dead |= set(world.night(index, count)[0])
        hurt = sum(any(o in index.dead for o in index.links[n]) for n in index.living())
        before = work["distances"]
        clean(index)
        spent.append(work["distances"] - before)
    return hurt, *spent


def catch_up(fresh, log):
    for kind, note, *place in log:
        if kind == "delete":
            fresh.dead.add(note)
        elif note not in fresh.places:
            add(fresh, note, place[0])
    return fresh


if __name__ == "__main__":
    world = World()
    index, question = world.first_index(), world.tests[0]
    assert recall(index, world.tests, search) == 1.0
    assert search(index, question)[0][:5] == [310, 210, 233, 0, 311]
    delete(index, 310)
    assert search(index, question)[0][:5] == [210, 233, 0, 311, 142] and len(index.places) == 400

    print("way               lowest recall   most compared   most stored   distances for cleaning")
    table = {}
    for name, clean in (("only mark", only_mark), ("repair each night", repair), ("rebuild above 20%", rebuild_above(0.2)),
                        ("rebuild above 50%", rebuild_above(0.5)), ("rebuild each night", rebuild_above(0))):
        rows, after = ten_nights(clean, search)
        table[name] = (round(min(r[0] for r in rows), 3), round(max(r[1] for r in rows)), max(r[2] for r in rows), sum(r[3] for r in rows))
        assert not lost(after)
        print(f"{name:18} {table[name][0]:12.3f} {table[name][1]:15} {table[name][2]:13} {table[name][3]:24,}")
    assert list(table.values()) == [(1.0, 106, 1200, 0), (0.995, 57, 400, 289_436), (1.0, 65, 480, 206_141),
                                    (1.0, 81, 720, 81_781), (1.0, 58, 400, 412_081)]

    print("\ncut out, no repair")
    rows, after = ten_nights(just_cut)
    show(rows)
    print("unreachable:", len(lost(after)), "of", len(after.living()))
    assert (round(rows[1][0], 3), round(rows[-1][0], 2), round(rows[-1][1]), len(lost(after))) == (0.975, 0.43, 45, 234)
    others = sorted(round(ten_nights(just_cut, seed=seed)[0][-1][0], 3) for seed in (1, 2, 3, 4))
    print("four other sets of notes end at", others)
    assert others == [0.175, 0.505, 0.735, 0.795]

    print("\n80 edits (found of 80, recall for all): in place", edit(True), " mark and add", edit(False))
    assert edit(True) == (17, 0.825) and edit(False) == (80, 1.0)

    nights = {count: one_night(count) for count in (1, 4, 20, 80, 160)}
    print("\ndeleted: (hurt notes, distances to repair, to rebuild)", nights)
    assert nights[1] == (7, 910, 55_744) and nights[80] == (202, 32_169, 42_382) and nights[160] == (205, 34_439, 29_941)

    index = World().first_index()
    index.dead = {n for n, p in index.places.items() if min(TOPICS, key=lambda t: distance(p, t)) == TOPICS[4]}
    corner = {}
    for ef in (10, 40, 100):
        left = [n for n in walk(index, TOPICS[4], ef, hide_dead=False)[0] if n not in index.dead]
        during, compared = walk(index, TOPICS[4], ef)
        corner[ef] = len(left), len(during), compared
    print(f"\na topic of {len(index.dead)} notes deleted. list: (left when removed afterwards, results of our walk, compared)", corner)
    assert len(index.dead) == 49 and corner == {10: (0, 10, 111), 40: (2, 40, 151), 100: (51, 100, 196)}

    world = World()
    old = world.first_index()
    fresh = rebuild(old)
    gone, new = world.night(old)
    log = [("add", n, p) for n, p in new.items()] + [("delete", n) for n in gone]
    catch_up(old, log)
    without = score(old, lambda index, p: walk(fresh, p), world.tests)[0]
    catch_up(fresh, log + log[-30:])
    with_log = score(old, lambda index, p: walk(fresh, p), world.tests)[0]
    print("\nrecall after the switch, without and with the log:", without, with_log)
    assert (without, with_log) == (0.76, 1.0)

    print("\n16 numbers per note, recall by night")
    for name, clean, lowest in (("repair", repair, 0.625), ("rebuild above 20%", rebuild_above(0.2), 0.925)):
        rows, _ = ten_nights(clean, dim=16)
        print(f"{name:18}", [round(r[0], 2) for r in rows])
        assert abs(min(r[0] for r in rows) - lowest) < 1e-9
    lows = [[round(min(r[0] for r in ten_nights(clean, dim=16, seed=seed)[0]), 3) for seed in (1, 2, 3, 4)] for clean in (repair, rebuild_above(0.2))]
    print("lowest night with four other sets of notes: repair", lows[0], " rebuild", lows[1])
    assert lows == [[0.46, 0.47, 0.58, 0.405], [0.82, 0.895, 0.93, 0.925]]
