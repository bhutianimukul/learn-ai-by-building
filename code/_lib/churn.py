"""Supplied for the lesson 9-rag/updates-and-deletes: notes that come and go, and a graph index that has to follow.

400 invented notes. A note is a number and a place. On the page a place has two numbers, so that you can draw it on a
map. World(dim=16) makes longer ones. Every night 80 of the living notes are deleted and 80 new ones arrive.

The graph has ONE layer. HNSW stacks several of these. It has no other shortcuts: a new note is linked, both ways, to
at most 6 near notes that lie in different directions, and a note that has more than 12 links keeps the best 12.

    index = World().first_index()       400 notes, linked
    index.places  {note: place}         index.links  {note: [notes]}         index.dead  a set, empty at first
    add(index, note, place)             put a new note in and link it
    walk(index, place, ef)              the graph search. Returns (the ef nearest that are not dead, notes compared)
    cut(index, gone)                    take these notes and every link to them out. Repairs nothing
    choose_links(index, place, notes)   of these notes, the ones worth a link: near, and in different directions
    exact(index, place, k)              the true k nearest living notes, by comparing with all of them
    score(index, search)                (recall@5, notes compared), average over 40 test places
    lost(index)                         living notes that no walk can reach
    work["distances"]                   every distance computed so far, for searching and for repairs alike

The random numbers can be repeated exactly in JavaScript, so the page's widget has the same notes and links. If you change
this file, change widgets/updates-and-deletes.js too. Standard library only.
"""
from bisect import insort
from heapq import heappop, heappush

TOPICS = [(180, 200), (420, 150), (200, 480), (430, 420), (330, 760), (640, 640), (820, 300), (800, 760)]
START_NOTES, PER_NIGHT, NEW_LINKS, MAX_LINKS = 400, 80, 6, 12
work = {"distances": 0}


def random_numbers(seed):
    while True:
        seed = seed * 48271 % 2147483647
        yield seed / 2147483647


class Index:
    def __init__(self):
        self.places, self.links, self.dead, self.start = {}, {}, set(), None

    def living(self):
        return [n for n in sorted(self.places) if n not in self.dead]


def distance(a, b):
    work["distances"] += 1
    return sum((x - y) ** 2 for x, y in zip(a, b))        # squared: the order is the same


def walk(index, place, ef=10, hide_dead=True):
    first = (distance(place, index.places[index.start]), index.start)
    seen, todo = {index.start}, [first]
    best = [] if hide_dead and index.start in index.dead else [first]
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
                    if not (hide_dead and n in index.dead):
                        insort(best, (d, n))
                        del best[ef:]
    return [n for _, n in best], len(seen)


def choose_links(index, place, notes, most=MAX_LINKS):
    """Nearest first. A note is skipped when one that was already chosen is nearer to it than `place` is."""
    chosen = []
    for d, n in sorted((distance(place, index.places[n]), n) for n in notes):
        if len(chosen) < most and all(d < distance(index.places[c], index.places[n]) for c in chosen):
            chosen.append(n)
    return chosen


def add(index, note, place):
    near = walk(index, place, 30, hide_dead=False)[0] if index.places else []
    index.places[note] = place
    index.links[note] = choose_links(index, place, near, NEW_LINKS)
    if index.start is None:
        index.start = note
    for other in index.links[note]:
        links = index.links[other]
        links.append(note)
        if len(links) > MAX_LINKS:
            index.links[other] = choose_links(index, index.places[other], links)


def cut(index, gone):
    gone = set(gone)
    for n in gone:
        del index.places[n], index.links[n]
    for n in index.links:
        index.links[n] = [other for other in index.links[n] if other not in gone]
    index.dead -= gone
    if index.start not in index.places:
        index.start = min(index.places)


def exact(index, place, k=5):
    return sorted(index.living(), key=lambda n: (distance(place, index.places[n]), n))[:k]


class World:
    """The same notes, deletions and test places for every index that is compared."""

    def __init__(self, dim=2, seed=7):
        self.numbers, self.dim, self.next_note = random_numbers(seed), dim, START_NOTES
        self.topics = TOPICS if dim == 2 else [[next(self.numbers) * 1000 for _ in range(dim)] for _ in range(8)]
        self.first = [self.new_place() for _ in range(START_NOTES)]
        self.tests = [self.new_place() for _ in range(40)]

    def new_place(self):
        r = self.numbers
        topic = self.topics[int(next(r) * 8)]
        return tuple(int(x + (next(r) + next(r) + next(r) - 1.5) * 200) for x in topic)

    def first_index(self):
        index = Index()
        for n, place in enumerate(self.first):
            add(index, n, place)
        return index

    def night(self, index, count=PER_NIGHT):
        """Which living notes go tonight, and {number: place} of the new ones."""
        living, gone = index.living(), []
        while len(gone) < count:
            gone.append(living.pop(int(next(self.numbers) * len(living))))
        new = {self.next_note + i: self.new_place() for i in range(count)}
        self.next_note += count
        return gone, new


def score(index, search, tests):
    right = compared = 0
    for place in tests:
        found, cost = search(index, place)
        right += len(set(found[:5]) & set(exact(index, place)))
        compared += cost
    return right / (5 * len(tests)), compared / len(tests)


def lost(index):
    seen, todo = {index.start}, [index.start]
    while todo:
        for n in index.links[todo.pop()]:
            if n not in seen:
                seen.add(n)
                todo.append(n)
    return [n for n in index.living() if n not in seen]


def ten_nights(clean, search=walk, dim=2, seed=7, nights=10):
    """Run the nights. clean(index) is called after each night's deletions and returns the index to go on with.
    One row per night: (recall, compared per question, notes stored, distances spent on deletions and cleaning)."""
    world = World(dim, seed)
    index = world.first_index()
    rows = [(*score(index, search, world.tests), len(index.places), 0)]
    for _ in range(nights):
        gone, new = world.night(index)
        index.dead |= set(gone)
        before = work["distances"]
        index = clean(index)
        spent = work["distances"] - before
        for note, place in new.items():
            add(index, note, place)
        rows.append((*score(index, search, world.tests), len(index.places), spent))
    return rows, index


def show(rows, every=(0, 1, 3, 5, 10)):
    print("night  recall@5  compared  stored")
    for night in every:
        recall, compared, stored, _ = rows[night]
        print(f"{night:5} {recall:9.3f} {compared:9.0f} {stored:7}")


# Finished versions of what the lesson builds.

def only_mark(index):
    return index


def just_cut(index):
    cut(index, set(index.dead))
    return index


def repair(index):
    """Give every note that links to a dead one new links, then take the dead ones out."""
    hurt = [n for n in index.living() if any(other in index.dead for other in index.links[n])]
    for n in hurt:
        near = walk(index, index.places[n], 30)[0]                      # living notes only
        kept = [other for other in index.links[n] if other not in index.dead]
        index.links[n] = choose_links(index, index.places[n], (set(near) | set(kept)) - {n})
        for other in index.links[n]:                                    # and a link back, where there is room
            if n not in index.links[other] and len(index.links[other]) < MAX_LINKS:
                index.links[other].append(n)
    cut(index, set(index.dead))
    return index


def rebuild(index):
    fresh = Index()
    for n in index.living():
        add(fresh, n, index.places[n])
    return fresh


def rebuild_above(limit):
    def clean(index):
        return rebuild(index) if len(index.dead) > limit * len(index.places) else index
    return clean
