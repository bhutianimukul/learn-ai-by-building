# Claims sheet: 9-rag/hnsw-1-the-graph

Written 2026-12-26. All pages were opened on that day and the quotes were read in the page or PDF text.

## Our own numbers

All computed by `code/9-rag/hnsw-1-the-graph.py`, which asserts them (a few seconds). 300 invented notes with two numbers, eight round groups, one layer, 3 links per new note, a list of 20 while building. Every cost is a count of compared notes, the same on every machine. No time was measured.

- The page uses seed 7, the first one tried. "Four other sets" are seeds 1, 2, 3, 4. With the limit "6 nearest": 86, 170, 88 and 147 notes reachable. With "6 spread out": 300 each time.
- The groups are tighter (spread 120) than in 9-rag/updates-and-deletes (200). With wider groups experiment 1 is milder. The groups were chosen so that the effect is visible on a small map.
- The number of groups, the width and the 3 links are our choice. The lesson says that the notes come in groups, and that this is why the bridges matter.

## Outside claims

| Claim in the lesson | Quote | Source |
|---|---|---|
| How the older one-layer graph is built | "constructed via consecutive insertion of elements in random order by bidirectionally connecting them to the M closest neighbors from the previously inserted elements" | https://arxiv.org/abs/1603.09320, section 2.1 |
| Early links become bridges | "Links to the closest neighbors of the elements inserted in the beginning of the construction later become bridges between the network hubs that keep the overall graph connectivity" | same |
| Nearest links only can split the graph | "a possible loss of global connectivity which leads to poor search results on clusetered data" (typo in the original, not quoted) | same |
| The link rule | "creates a connection to a candidate only if it is closer to the base (inserted) element compared to any of the already connected candidates" | same, section 3 |
| HNSW needs no shuffle | "does not require the elements to be shuffled before the insertion" | same, section 3 |
| Hubs grow | "the average number of hub connections grows logarithmically with an increase of the network size" | same, section 3 |
| The perfect graph | "Delaunay graph [25, 26] (a graph which guranties that the result of a basic greedy graph traversal is always the nearest neighbor)" | same, section 2.1 |
| It is impractical with many numbers | "the average degree of Delaunay graph scales exponentially with the dimensionality" | same, section 4.2.1 |
| pgvector's trade | "By default, pgvector performs exact nearest neighbor search, which provides perfect recall." "trades some recall for speed" | https://github.com/pgvector/pgvector (README) |
| hnswlib ships an exact index | "Comparing between HNSW and brute-force results may help with finding the desired HNSW parameters" | https://github.com/nmslib/hnswlib/blob/master/TESTING_RECALL.md |

## Could not confirm, or our own judgement

- No library and no database was run. The page says so.
- "About six links per note" for a Delaunay graph in the plane is a standard result of geometry (the average is below six). No source was opened for it.
- The Monday check with 100 stored vectors is our advice.
- The comparison with asking people for a street is ours.

## Browser list

1. `<walk-map>`: default question, list 1: nearest note found, 35 compared. "Ask a hard question": missed, 48 compared, one red ring close to the cross. List 10: 5 of 5.
2. Arrow keys move the cross when the map has the focus, and the page does not scroll.
3. The flow follows the map. For the hard question with list 1 the last step says "Wrong". Wide and narrow: up to eight text lines beside or under the picture, not cut off.
4. The flow's question "Which note does the walk step to?" is not answered by the picture of the step before.
5. 390 px: map on top, buttons wrap, the table fits, no sideways scroll. Both themes: bright dots clearly different from dim ones.
6. Hand notes: the text beside the red circle ("nearer, and not linked to stop?") does not touch the circle.
7. All cells finish quickly in Pyodide. In terminal Python each needs well under half a second.
