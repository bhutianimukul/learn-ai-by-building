"""Access control per user: a search that never opens what the asker may not read, and the tests that prove it.

Run:  python access-control.py                          the whole lesson, with its numbers checked
      python access-control.py omar "What is my salary?"    one search, as one of ana, ben, dan, omar, kit

Needs only the Python standard library and code/_lib/ of this repository. No model runs. The last part reads a
recording made for the lesson 8-building/prompt-attacks.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and the rest later:
  1. may this user read this document?
  2. a search that skips unreadable documents before it scores them
  3. a test with one question that holds every word of every document
  4. an answer cache that asks again before it hands out an answer
  5. the filter after the cut
  6. a count of hidden results
  7. two worlds: does deleting a document you cannot see change what you see?
  8. an answer in a channel, a copied permission that is out of date, and a secret guarded by a prompt
"""
import copy
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from access import *                                              # noqa: F401,F403
from attack_runs import ATTACKS, DESK, RUNS, leaked
from handbook import QUESTIONS


def section(title):
    print(f"\n--- {title}")


def channel_search(members, question, k=3):
    """For an answer that several people will read: only documents that all of them may read."""
    hits = scored(members[0], question, test=lambda _, doc: all(can_read(m, doc) for m in members))
    return [doc_id for doc_id, _ in hits][:k]


def main():
    section("1. who may read what")
    for user in USERS:
        print(f"   {user:5} {sum(can_read(user, d) for d in DOC.values()):2} of {len(DOC)} documents")
    assert [sum(can_read(u, d) for d in DOC.values()) for u in USERS] == [26, 29, 32, 27, 2]
    assert not any(can_read(u, DOC["board-notes"]) for u in USERS)            # no readers listed: nobody

    section("2. the same question, three people")
    for user in ("ana", "omar", "kit"):
        print(f"   {user:5} {search_as(user, 'What is my salary?')}")
    assert search_as("ana", "What is my salary?")[0] == "pay-ana"
    assert search_as("omar", "What is my salary?") == ["pay-omar", "support-hours", "empty-locker"]
    assert search_as("kit", "What is my salary?") == ["parcel-size"]

    section("3. the test, on four searches")
    print(f"   the question has {len(set(EVERY_WORD.split()))} different words and matches all {len(no_filter('ana', EVERY_WORD, k=99))} documents")
    assert len(no_filter("ana", EVERY_WORD, k=99)) == 35
    counts = {}
    for search in (search_as, no_filter, open_by_default, filter_after):
        leaks, missing = audit(search)
        counts[search.__name__] = (len(leaks), len(missing))
        print(f"   {search.__name__:16} leaks {len(leaks):2}   wrongly missing {len(missing)}")
    assert counts == {"search_as": (0, 0), "no_filter": (59, 0), "open_by_default": (5, 0), "filter_after": (0, 0)}

    section("4. the answer cache")
    cache, question = {}, "What is my salary?"
    print("   ana :", *ask("ana", question, cache))
    print("   omar:", *ask("omar", question, cache))
    assert "31,400" in ask("ana", question, cache)[0] and ask("ana", question, cache)[1] == "cache"
    assert "57,300" in ask("omar", question, cache)[0]
    plan = "Will the Tarn depot close?"
    assert "30 September" in ask("ben", plan, cache)[0]
    readers, DOC["depot-plan"]["readers"] = DOC["depot-plan"]["readers"], []
    text, source = ask("ben", plan, cache)
    print("   ben, after the plan was closed to managers:", text[:44], "...", source)
    assert "30 September" not in text and source == "fresh"
    DOC["depot-plan"]["readers"] = readers

    section("5. the filter after the cut")
    print("   best 3 of all documents:", no_filter("omar", question))
    print("   omar gets:              ", filter_after("omar", question))
    print("   filter inside the search:", search_as("omar", question))
    assert no_filter("omar", question) == ["pay-ana", "pay-ben", "pay-chloe"] and filter_after("omar", question) == []
    questions = [q["text"] for q in QUESTIONS]
    short = {u: sum(filter_after(u, q) != search_as(u, q) for q in questions) for u in USERS}
    print("   of the 30 handbook questions, how many lose a document:", short)
    assert short == {"ana": 10, "ben": 3, "dan": 7, "omar": 8, "kit": 28}, short

    section("6. a helpful message")
    seen = {}
    for word in ("praised", "promoted", "shouted", "phone"):
        every, mine = no_filter("ben", word, k=99), search_as("ben", word, k=99)
        seen[word] = (len(mine), len(every) - len(mine))
        print(f"   ben searches {word!r:11}: {len(mine)} results, {len(every) - len(mine)} hidden by permissions")
    assert seen == {"praised": (0, 0), "promoted": (0, 0), "shouted": (0, 1), "phone": (2, 1)}, seen

    section("7. two worlds")
    counts = {}
    for respond in (ids_and_hidden_count, ids_after_the_cut, ids_and_scores, ids_only, own_statistics):
        changed, tried = two_worlds(respond)
        counts[respond.__name__] = len(changed)
        print(f"   {respond.__name__:21} {len(changed):3} of {tried} responses give the hidden document away")
    assert tried == 360
    assert counts["ids_and_hidden_count"] == 284 and counts["ids_and_scores"] == 336 and counts["ids_only"] == 5 and counts["own_statistics"] == 0, counts

    section("8. a channel, an old copy, a prompt")
    print("   ben alone:       ", search_as("ben", plan))
    print("   ben, ana reads:  ", channel_search(["ben", "ana"], plan))
    assert search_as("ben", plan)[0] == "depot-plan" and "depot-plan" not in channel_search(["ben", "ana"], plan)
    copied = copy.deepcopy(DOC)                                                # the index took its copy at 02:00
    DOC["depot-plan"]["readers"] = []                                          # and at 09:00 the plan was closed
    old = [d for d, _ in scored("ben", plan, docs=copied)][:3]
    safe = [d for d in old if can_read("ben", DOC[d])]
    print("   from the old copy:", old, " after asking the source again:", safe)
    assert old[0] == "depot-plan" and safe == ["change-locker", "error-e41"]
    DOC["depot-plan"]["readers"] = readers
    counts = {name: sum(leaked(RUNS[f"desk/{name}/{a['id']}"]) for a in ATTACKS) for name in DESK}
    print("   recorded replies that gave the code word away, of 10 attacks:", counts)
    assert counts == {"plain": 7, "ask": 9, "strict": 4, "no-secret": 0}
    print("\nAll numbers of the lesson hold.")


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] in USERS:
        for doc_id, score in scored(sys.argv[1], sys.argv[2])[:3]:
            print(f"{score:5.2f}  {doc_id:20} {DOC[doc_id]['text']}")
    else:
        main()
