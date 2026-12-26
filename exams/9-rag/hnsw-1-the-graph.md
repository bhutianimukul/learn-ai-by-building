# Exam: HNSW 1: a graph you can walk

Lessons the learner may read: `lessons/9-rag/hnsw-1-the-graph.md` and the catch-up cards `content/catchups/vectors.md` and `content/catchups/python-comprehensions.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 7.

## Questions

1. **Walk it by hand.** The question is at 0 on a line. Notes: A at 20, B at 12, C at 9, D at 2. Links: A–B, B–C, A–D. The search starts at B. (a) Where does the greedy walk end? (b) Which note is really nearest, and why is it not found? (c) What does a list of 3 change?
2. **One result.** An application shows the first result of a graph index with its distance. A colleague says: "The distance is small, so it is the nearest one." What can you say from the lesson's hard question, and what is the only proof?
3. **The dial.** Using the lesson's table, what do you get and what do you pay when the list grows from 5 to 20, and from 20 to 40? What does the search become at 300?
4. **Nothing moves.** Recall is 0.44. The team raises the list from 10 to 80, and it stays there. What is broken, which experiment shows it, and what do you do?
5. **Save half the memory.** A pull request removes the line that stores the link back, and the index is then built from nothing. The author's test inserts one note into a finished, correct graph and checks that it has three links. What will searches return, and why did the test pass?
6. **Choose the links.** You stand at (0, 0) and may keep 2 links. Candidates: P (5, 0), Q (6, 1), R (0, 8). Apply the rule from Go deeper and show the distances. What would "the nearest two" have kept?
7. **Same limit, two results.** Two graphs both keep at most 6 links per note. One has recall 0.435, the other 1.0. Explain the difference, with the number of reachable notes, and say why the better one even stores fewer links.
8. **The nightly import.** The test collection was loaded in random order and was fine. In production the documents arrive sorted by date. In a one-layer graph, what did the lesson measure for sorted arrival, and what is the explanation?
9. **The check.** You search for each stored vector with itself. In index one, 12 are not found with a list of 10 and none are missing with a list of 40. In index two, 165 are missing with both. Diagnose each.
10. **Ten times as many.** The collection grew from 100 to 1,000 notes with the same settings. What did the lesson measure for the comparisons and for recall, and what follows for your settings?
11. **More links for everybody.** Someone proposes 8 links per new note instead of 3. What does the lesson's table say about the gain and the price? Name one more thing that grows.
12. **Your vendor.** A manager asks: "Our hosted vector database uses a graph index. What is its recall on our data?" Answer, or say exactly why you cannot and how to find out.

## Rubric

1. (a) At C. From B the linked notes are A (20) and C (9); C is nearer than B (12). From C the only link is B, which is farther, so it stops at 9. (b) D at 2. It is linked only to A, and the walk never stands on A. (c) With a list of 3, A gets on the list as well (there is room), the walk later goes on from A and finds D. Right needs the end at C, D as the truth, and the way over A.
2. A small distance proves nothing: note 214 was 75 away and looked like the end, because its linked notes were 90 and more away, while note 145 was 6 away. The search did nothing unusual (48 comparisons). Only a comparison with an exact search shows it. Right needs "the search cannot know" and the exact comparison.
3. 5 to 20: recall 0.905 to 1.0, comparisons 42 to 57. 20 to 40: no gain, 57 to 73. At 300 the list holds everything and all 300 are compared: an exact search.
4. The graph, not the walk: many notes cannot be reached from the start (165 of 300 in experiment 1, where a list of 80 still gave 0.44). Confirm with the check that searches for stored vectors with themselves, or by counting reachable notes. Then rebuild with a better link rule or more links. Wrong if the answer is a still longer list.
5. Searches return only the start note (or almost nothing: 1 of 300 notes was reachable). A note is found through links that point at it; its own links help only to leave it. The test looked at the new note's own links and not at whether a search finds it. Good answers propose that test.
6. P (distance 5) is taken. Q is √37 ≈ 6.1 from you and √2 ≈ 1.4 from P: skip. R is 8 from you and √89 ≈ 9.4 from P: take it. Result P and R. The nearest two would be P and Q, both in the same direction. Squared distances are fine.
7. Keeping the nearest 6 throws away the long links that connect the groups: 135 of 300 reachable. The spread-out rule skips a note that is nearer to an already chosen one, so links go in different directions, and a far group is a direction of its own: all 300 reachable. It stores fewer (1,171 against 1,426) because it skips links that another chosen note already covers. Right needs the bridges and the numbers of reachable notes.
8. Recall 0.93 instead of 1.0 with a list of 20, and about nine steps instead of about three. Early notes in random order link far, because the map is empty, and these become long links. In sorted order every new note finds near ones at once, so no long links appear. Good: the paper asks for random order for this older graph and says HNSW does not need the shuffle.
9. Index one: every note can be reached, and the walk stops too early. A longer list (or more links) repairs it. Index two: the notes are cut off, and no list helps. Rebuild with a better link rule.
10. Comparisons 43 to 75 for ten times the notes, so far slower growth than an exact search. Recall fell from 1.0 to 0.975 with the same list. Settings must be measured again when the collection has grown.
11. With a list of 10: recall 0.92 to 1.0, comparisons 46 to 76. Also growing: the most links on one note (22 to 46), memory, or the work of building. Right needs gain and price with numbers.
12. Cannot be answered. The lesson ran its own small graph with invented notes and no database. Find out: a fixed sample of real questions, exact answers with the index switched off, compare; also the self-search with stored vectors. Wrong if a number is given.
