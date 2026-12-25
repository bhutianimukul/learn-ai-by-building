"""Which chunks of the two long documents are nearest to each question, by a recorded embedding model.

Python in the browser cannot run the model, so every chunk and every question was embedded once on a server
(job: recordings/handbook-chunks.json). This file keeps the result that the lesson needs: for each chunker and
size, and for each of the 14 questions in order, the numbers of the 3 chunks with the highest cosine similarity.
The numbers count the chunks of LONG_DOCS in order, both documents together, as in all_chunks().

Needs handbook_long.py. Standard library only.
"""
import json

try:
    LONG_DOCS                                  # in a cell, handbook_long is already loaded
except NameError:
    from handbook_long import CHUNKERS, LONG_DOCS, LONG_QUESTIONS, fixed, holds, words

NEAREST_RECORDING = {
    "model": "Xenova/all-MiniLM-L6-v2",
    "revision": "751bff37182d3f1213fa05d7196b954e230abad9",
    "weights": "8-bit (dtype q8)",
    "library": "Transformers.js 4.3.2",
    "how": "one text per call, mean pooling, normalised to length 1",
    "date": "2026-12-25",
    "machine": "GitHub Actions runner, CPU (Intel(R) Xeon(R) 6975P-C, 4 threads)",
}

NEAREST = json.loads(r"""
{
"fixed 60": [[18,0,5],[25,26,27],[11,5,23],[0,2,21],[23,27,24],[26,31,11],[26,29,30],[28,27,31],[5,4,17],[15,17,9],[27,28,31],[12,9,13],[12,11,13],[26,29,31]],
"sentence 60": [[20,21,5],[29,27,28],[12,13,26],[0,2,1],[29,26,25],[12,33,28],[28,29,33],[30,31,32],[6,5,4],[17,19,16],[31,30,32],[10,15,14],[15,12,13],[35,28,29]],
"recursive 60": [[24,0,6],[34,36,31],[14,32,40],[0,3,27],[30,32,36],[35,40,13],[35,43,40],[37,39,36],[6,7,5],[23,19,18],[37,39,36],[15,11,16],[15,13,14],[43,35,41]],
"structure 60": [[27,6,0],[37,39,38],[17,35,45],[0,3,2],[39,35,33],[45,46,38],[38,48,39],[41,44,42],[8,7,5],[26,22,23],[41,40,44],[21,19,20],[18,17,16],[48,45,38]],
"overlap 60": [[0,23,6],[31,33,32],[14,29,13],[0,3,25],[28,33,29],[13,32,38],[32,33,39],[34,35,33],[5,6,7],[19,21,18],[35,34,30],[15,11,17],[14,13,15],[32,39,40]],
"fixed 120": [[9,1,2],[12,13,16],[5,2,14],[0,1,10],[11,12,13],[13,16,5],[13,15,12],[14,13,15],[2,9,3],[7,8,4],[14,13,12],[6,4,9],[6,9,5],[13,16,15]],
"sentence 120": [[10,1,2],[14,13,12],[6,2,16],[0,1,11],[13,14,12],[15,16,17],[14,17,16],[15,16,14],[2,3,10],[9,13,1],[15,16,13],[6,5,7],[6,7,5],[17,14,15]],
"recursive 120": [[11,1,19],[15,16,13],[7,18,19],[0,1,12],[14,13,15],[18,6,17],[15,19,18],[16,17,18],[3,2,19],[9,10,6],[16,14,18],[7,5,8],[7,15,18],[19,18,15]],
"structure 120": [[14,0,4],[19,20,17],[8,24,7],[0,2,1],[20,17,19],[24,7,22],[19,25,20],[21,23,22],[4,3,15],[13,11,12],[21,23,17],[10,9,6],[8,7,10],[25,19,23]],
"overlap 120": [[11,2,3],[16,15,17],[7,6,18],[0,1,13],[14,16,15],[6,19,21],[16,19,20],[17,18,19],[3,2,15],[10,9,1],[18,17,15],[7,5,8],[7,6,12],[20,16,19]],
"fixed 240": [[4,0,1],[6,7,8],[2,7,8],[0,5,1],[6,7,8],[7,8,2],[8,7,6],[7,8,6],[1,4,5],[3,2,0],[7,6,8],[3,2,4],[3,2,5],[8,7,6]],
"sentence 240": [[4,0,1],[6,7,8],[2,3,8],[0,1,5],[6,7,8],[8,7,2],[8,7,6],[7,8,6],[1,5,7],[4,0,2],[7,6,8],[3,2,4],[3,2,5],[8,7,6]],
"recursive 240": [[5,0,1],[7,6,8],[3,1,8],[0,1,5],[6,7,8],[8,3,7],[8,7,6],[7,8,6],[1,5,7],[4,2,0],[7,6,8],[3,4,2],[3,5,8],[8,7,9]],
"structure 240": [[7,0,2],[11,13,10],[4,14,13],[0,1,8],[10,11,14],[14,9,13],[11,15,13],[12,13,14],[2,8,0],[6,3,1],[12,13,10],[5,4,0],[4,5,8],[15,11,13]]
}
""")


def overlapping(text, size):
    """Fixed chunks that repeat the last fifth of the chunk before: 12 words at 60, 24 at 120."""
    return fixed(text, size, size // 5)


def all_chunks(chunker, size):
    return [chunk for text in LONG_DOCS.values() for chunk in chunker(text, size)]


def nearest_chunks(name, size):
    """For each question, in order: the 3 chunks nearest in meaning. name is a key of CHUNKERS, or "overlap"."""
    chunks = all_chunks(overlapping if name == "overlap" else CHUNKERS[name], size)
    return [[chunks[i] for i in row] for row in NEAREST[f"{name} {size}"]]
