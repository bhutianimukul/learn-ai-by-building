"""Metadata filtering: before, after and during a graph search, and the query that breaks each one.

Run:  python metadata-filtering.py                     the whole lesson, with its numbers checked
      python metadata-filtering.py Aldham              one city, for the eight questions of the lesson

Standard library only. No model runs here: 600 invented notes stand on a map (code/_lib/field_notes.py).

  1. filter first: always right, the price is the number of matches
  2. filter afterwards: a fixed price, and results go missing
  3. filter during the walk: right, and slow when matches are rare
  4. a planner that counts first
  5. a broad filter in the wrong corner
  6. a walk that enters matching notes only
  7. a longer list each time
  8. extra links inside each value, and two filters at once
  9. the same with 32 numbers per note
"""
import math
import random
import sys
from operator import mul
from pathlib import Path

LIB = Path(__file__).resolve().parents[1] / "_lib"
exec(compile((LIB / "field_notes.py").read_text(encoding="utf-8"), "field_notes.py", "exec"))      # one set of names, as in the cells

ALL = range(len(NOTES))
app = where(product="app")


def table(search, filters=FILTERS):
    show_filters(search, filters)
    return {name: [round(x, 2) for x in measure(search, keep)] for name, keep in filters.items()}


def planned(limit):
    def search(place, keep, k):
        if sum(map(keep, ALL)) <= limit:
            return pre_filter(place, keep, k)
        return filtered_walk(place, keep, k)
    return search


def only_matches(place, keep, k):
    return filtered_walk(place, keep, k, enter=keep)


def keep_going(place, keep, k, ef=20, limit=1000):
    total = 0
    while True:
        found, compared = post_filter(place, keep, k, ef)
        total += compared
        if len(found) == k or total >= limit:
            return found, total
        ef *= 2


def add_links(field, links):
    more = {n: list(others) for n, others in links.items()}
    for value in {note[field] for note in NOTES}:
        for n, others in link_up(n for n in ALL if NOTES[n][field] == value).items():
            more[n] += [o for o in others if o not in more[n]]
    return more


def inside(links):
    return lambda place, keep, k: filtered_walk(place, keep, k, enter=keep, links=links, start=next(filter(keep, ALL)))


def one_city(city):
    keep = where(city=city)
    if not any(map(keep, ALL)):
        sys.exit(f"No note is from {city!r}. Cities: {', '.join(FILTERS)}")
    for text, place in zip(QUESTIONS, PLACES):
        print(text)
        for name, search in (("first", pre_filter), ("afterwards", post_filter), ("during", filtered_walk)):
            found, compared = search(place, keep, 5)
            print(f"   {name:11} {len(found)} of 5, {compared:3} compared: {found}")


def more_numbers():
    """Vectors of 32 numbers around 8 centres. Returns {(matches, way): (came back, right, compared)}."""
    global distance
    r = random.Random(0)
    centres = [[r.gauss(0, 1) for _ in range(32)] for _ in range(8)]

    def one():
        v = [c + r.gauss(0, 1) for c in r.choice(centres)]
        size = math.hypot(*v)
        return [x / size for x in v]

    def far(a, b):
        return 1 - sum(map(mul, a, b))

    vectors, questions = [one() for _ in range(1000)], [one() for _ in range(20)]
    distances = [[far(q, v) for v in vectors] for q in questions]
    links = {0: []}
    for i in range(1, 1000):
        links[i] = sorted(range(i), key=lambda j: far(vectors[i], vectors[j]))[:6]
        for other in links[i]:
            links[other].append(i)
    lucky = [r.random() for _ in range(1000)]

    def afterwards(q, keep):
        found, compared = walk(q, 20, links)
        return [n for n in found if keep(n)][:5], compared

    ways = {"afterwards": afterwards,
            "during": lambda q, keep: filtered_walk(q, keep, 5, links=links),
            "only matches": lambda q, keep: filtered_walk(q, keep, 5, links=links, enter=keep)}
    flat, results = distance, {}
    distance = lambda question, n: distances[question][n]
    for share in (0.5, 0.1, 0.01):
        matching = [n for n in range(1000) if lucky[n] < share]
        for name, search in ways.items():
            got = [search(q, lambda n: lucky[n] < share) for q in range(20)]
            right = sum(len(set(f) & set(nearest(q, matching, 5))) for q, (f, _) in enumerate(got))
            row = (sum(len(f) for f, _ in got) / 20, right / 20, round(sum(c for _, c in got) / 20))
            results[len(matching), name] = row
            print(f"{len(matching):7}   {name:13}", *row)
    distance = flat
    return results


def main():
    print("1. filter first")
    assert table(pre_filter) == {"Northgate": [5, 5, 318], "Overby": [5, 5, 219], "Aldham": [5, 5, 55], "Wexcombe": [5, 5, 8]}

    print("\n2. filter afterwards")
    got = table(post_filter)
    assert [v[0] for v in got.values()] == [5, 4.9, 1.38, 0.17] and round(got["Aldham"][2]) == 97
    assert sum(not post_filter(p, FILTERS["Wexcombe"], 5)[0] for p in PLACES) == 34

    print("\n3. filter during the walk")
    got = table(filtered_walk)
    assert all(v[1] == 5 for v in got.values()) and [round(v[2]) for v in got.values()] == [117, 136, 320, 600]

    print("\n4. a planner, average over the four filters")
    averages = [round(sum(measure(s, keep)[2] for keep in FILTERS.values()) / 4) for s in (pre_filter, filtered_walk, planned(150))]
    print("filter first, walk, planned:", averages)
    assert averages == [150, 293, 79] and all(measure(planned(150), keep)[1] == 5 for keep in FILTERS.values())

    print("\n5. product is app:", sum(map(app, ALL)), "notes. On a list of 20 and of 40:")
    lists = [[sum(map(app, walk(p, ef)[0])) for p in PLACES[:8]] for ef in (20, 40)]
    print(*lists, sep="\n")
    assert sum(map(app, ALL)) == 206 and lists == [[2, 3, 1, 2, 1, 15, 18, 19], [2, 3, 1, 6, 1, 34, 36, 38]]
    assert len(post_filter(PLACES[2], app, 5)[0]) == 1 and filtered_walk(PLACES[2], app, 5)[1] == 340

    print("\n6. enter matching notes only")
    got = table(only_matches)
    assert got["Aldham"][:2] == [5, 0.65] and got["Northgate"][1] == 4.97 and round(got["Northgate"][2]) == 63
    refunds, compared = only_matches(PLACES[4], FILTERS["Aldham"], 5)
    assert compared == 9 and not set(refunds) & set(pre_filter(PLACES[4], FILTERS["Aldham"], 5)[0])
    assert {NOTES[n]["topic"] for n in pre_filter(PLACES[4], FILTERS["Aldham"], 5)[0]} == {"refunds"}

    print("\n7. a longer list each time")
    got = table(keep_going)
    assert got["Aldham"][0] == 5 and round(got["Aldham"][2]) == 403
    assert got["Wexcombe"][0] == 4.08 and round(got["Wexcombe"][2]) == 1166

    print("\n8. extra links inside each city")
    by_city = add_links("city", LINKS)
    got = table(inside(by_city))
    assert all(v[1] == 5 for v in got.values()) and round(got["Aldham"][2]) == 46
    assert [round(sum(map(len, x.values())) / 600, 1) for x in (LINKS, by_city)] == [11.9, 18.7]
    print("two filters at once, with links for city and for product")
    got = table(inside(add_links("product", by_city)), {f"{c[:6]}+app": where(city=c, product="app") for c in ("Northgate", "Overby", "Aldham")})
    assert [v[1] for v in got.values()] == [5, 4.05, 4.45]

    print("\n9. 32 numbers per note: matches, way, came back, right, compared")
    got = more_numbers()
    assert got[100, "afterwards"][0] == 1.65 and got[100, "only matches"][:2] == (5, 0.2)
    assert got[13, "during"][2] == 1000 and got[498, "during"][1] == 4.7

    print("\nAll numbers of the lesson hold.")


if __name__ == "__main__":
    one_city(sys.argv[1]) if len(sys.argv) > 1 else main()
