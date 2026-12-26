"""The map, the graph and the measurements of the lesson 9-rag/metadata-filtering.

600 invented notes of technicians. A real embedding has hundreds of numbers. Here a note has two, x and y, so that you
can see it on a map: notes about the same subject lie near each other. The code works the same for longer vectors.

    NOTES       600 notes: x, y, topic, city, product. A note is known by its number, 0 to 599
                city does not depend on the place on the map. product does: most "app" notes lie in three topics
    PLACES      40 test questions, each a place (x, y) on the map. The first 8 have words, in QUESTIONS
    where(city="Aldham")          a filter: a function that says whether note n qualifies. anything lets every note pass
    distance(place, n)            the squared distance. It gives the same order as the distance
    nearest(place, notes, k)      the k nearest of these notes, by comparing with every one of them
    LINKS       {note: the notes it is linked to}. link_up made it: notes arrive one by one, and each new one is linked,
                both ways, to the 6 nearest that are already there. Early notes get long links, late notes short ones
    walk(place, ef)               the graph search, without a filter. Returns (the ef best found, notes compared)
    measure(search, keep, k)      over the 40 places: how many results came back, how many of them belong to the true
                                  k nearest that qualify, and how many notes were compared, on average
    show_filters(search)          prints measure for the filters of the lesson

The numbers come from a small random generator that JavaScript can repeat exactly, so the page's widget draws the same
map. If you change the data here, change widgets/metadata-filtering.js too. Standard library only.
"""
from bisect import insort
from heapq import heappop, heappush

TOPICS = [("doors", 180, 200), ("batteries", 420, 150), ("winter", 200, 480), ("screens", 430, 420),
          ("refunds", 330, 760), ("pickup codes", 640, 640), ("the app", 820, 300), ("sign-in", 800, 760)]
QUESTIONS = ["The door will not open", "The battery is empty too soon", "The lock is frozen", "The screen stays dark",
             "A customer wants money back", "The code is refused", "The app closes by itself", "I cannot sign in"]


def random_numbers(seed):
    while True:
        seed = seed * 48271 % 2147483647
        yield seed / 2147483647


def make_notes(count=600):
    r, notes = random_numbers(7), []
    for _ in range(count):
        topic, x, y = TOPICS[int(next(r) * 8)]
        x = int(x + (next(r) + next(r) + next(r) - 1.5) * 200)
        y = int(y + (next(r) + next(r) + next(r) - 1.5) * 200)
        c, p = next(r), next(r)
        city = "Northgate" if c < 0.5 else "Overby" if c < 0.88 else "Aldham" if c < 0.98 else "Wexcombe"
        product = "app" if p < (0.85 if topic in ("the app", "sign-in", "pickup codes") else 0.04) else "locker"
        notes.append({"x": x, "y": y, "topic": topic, "city": city, "product": product})
    return notes


def make_places(count=40):
    r = random_numbers(99)
    return [(int(x + (next(r) - 0.5) * 160), int(y + (next(r) - 0.5) * 160))
            for _, x, y in (TOPICS[i % 8] for i in range(count))]


NOTES = make_notes()
PLACES = make_places()


def anything(n):
    return True


def where(**wanted):
    return lambda n: all(NOTES[n][field] == value for field, value in wanted.items())


def distance(place, n):
    return (place[0] - NOTES[n]["x"]) ** 2 + (place[1] - NOTES[n]["y"]) ** 2


def nearest(place, notes, k):
    return sorted(notes, key=lambda n: (distance(place, n), n))[:k]


def link_up(notes, m=6):
    notes = list(notes)
    links = {n: [] for n in notes}
    for i, n in enumerate(notes):
        for other in nearest((NOTES[n]["x"], NOTES[n]["y"]), notes[:i], m):
            links[n].append(other)
            links[other].append(n)
    return links


LINKS = link_up(range(len(NOTES)))


def walk(place, ef, links=LINKS, start=0):
    """Go to the nearest note that is still open, look at its neighbours, and keep the ef best.

    Stop when the nearest open note is farther away than the worst of a full list."""
    first = (distance(place, start), start)
    seen, todo, best = {start}, [first], [first]
    while todo:
        far, here = heappop(todo)
        if len(best) == ef and far > best[-1][0]:
            break
        for n in links[here]:
            if n not in seen:
                seen.add(n)
                d = distance(place, n)
                if len(best) < ef or d < best[-1][0]:
                    heappush(todo, (d, n))
                    insort(best, (d, n))
                    del best[ef:]
    return [n for _, n in best], len(seen)


def measure(search, keep, k=5, places=PLACES):
    came = right = compared = 0
    for place in places:
        found, cost = search(place, keep, k)
        came += len(found)
        right += len(set(found) & set(nearest(place, filter(keep, range(len(NOTES))), k)))
        compared += cost
    return came / len(places), right / len(places), compared / len(places)


FILTERS = {"Northgate": where(city="Northgate"), "Overby": where(city="Overby"),
           "Aldham": where(city="Aldham"), "Wexcombe": where(city="Wexcombe")}


def show_filters(search, filters=FILTERS):
    print(f"{'filter':10} {'notes':>5} {'came back':>10} {'right':>6} {'compared':>9}")
    for name, keep in filters.items():
        came, right, compared = measure(search, keep)
        print(f"{name:10} {sum(map(keep, range(len(NOTES)))):5} {came:10.2f} {right:6.2f} {compared:9.0f}")


# Finished versions of what the lesson builds, for the cells after it.

def pre_filter(place, keep, k):
    matching = [n for n in range(len(NOTES)) if keep(n)]
    return nearest(place, matching, k), len(matching)


def post_filter(place, keep, k, ef=20):
    found, compared = walk(place, ef)
    return [n for n in found if keep(n)][:k], compared


def filtered_walk(place, keep, k, ef=20, enter=anything, links=LINKS, start=0):
    """walk, but only notes that pass `keep` get on the list. `enter` says which notes may be visited at all."""
    first = (distance(place, start), start)
    seen, todo, best = {start}, [first], [first] if keep(start) else []
    while todo:
        far, here = heappop(todo)
        if len(best) == ef and far > best[-1][0]:
            break
        for n in links[here]:
            if n not in seen and enter(n):
                seen.add(n)
                d = distance(place, n)
                if len(best) < ef or d < best[-1][0]:
                    heappush(todo, (d, n))
                    if keep(n):
                        insort(best, (d, n))
                        del best[ef:]
    return [n for _, n in best][:k], len(seen)
