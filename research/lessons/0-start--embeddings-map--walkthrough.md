# Walk-through: "Embeddings" (`0-start/embeddings-map`)

Stage 3, 25 December 2026. Done in the built-in browser at 1280 and 390 px, as a senior engineer with no machine learning who skipped every earlier lesson. Every activity was done, with two or three wrong answers per step.

## Core time

**About 20 minutes (19 to 20), measured after the changes. Before them it was about 21.5.**

| Part | Count | Minutes |
|---|---|---|
| Prose from the first line to the end of Break it, with question and reveal text | 2,089 words at 220 a minute | 9.5 |
| Questions | 7, about 12 s each | 1.4 |
| Map: load, three things to try | | 1.5 |
| Search and the 16-step animation, with its question | | 1.3 |
| Code along | 5 cells: 45, 45, 60, 75, 90 s | 5.3 |
| Break it runs | experiment 1 once, experiment 2 twice with one edit | 1.0 |
| Total | | 20.0 |

To get there, the Hindi experiment (about 230 words, a question and a cell) moved to the first section of Go deeper, and about 100 more words were cut from the core. The longest stretch without something to do is about 165 words (the reveal of the last question in The idea, the hash comparison and the Code along introduction). The reference lesson's longest is about 190.

`minutes: 20` stays. There is no slack: a further addition to the core needs a cut.

## Found and changed

### From the build report

| Finding | Change |
|---|---|
| Before a search the flow showed "This flow could not be drawn: Press Load…" | The widget hides its flow player until the first search, shows it when results arrive and hides it again on Reset. Same pattern as `widgets/run-a-tiny-model.js`. The prose now says the animation appears after Search |
| With 11 sentences "Add two Hindi sentences" was off without a reason that fits | The line under the buttons now reads: "“Add two Hindi sentences” is off because it needs 2 free rows and 1 is left: the map holds at most 12 sentences. Remove a sentence with ×, or press Reset." The limit stays at 12, the size the map was tested at |
| `s5-search` with `(REAL[d], d)` stopped with Python's `list.__format__` TypeError | The vectors in `code/_lib/real_embeddings.py` are now a `list` subclass whose only addition is a clear message when a whole vector is formatted as one number: "This is a whole embedding, a list of 384 numbers, where one score was expected. A score is ONE number: compare two embeddings, for example cosine(q, REAL[d])." Slices are plain lists, and the full script still passes |
| Same cell with `cosine(q, d)`: "can't multiply sequence by non-int of type 'float'" (found here) | This one is raised inside the reader's own `dot`, so it cannot be replaced. The starter now says "d is a text. REAL[d] is its 384 numbers." on the line above the gap, and a second hint explains a TypeError |
| Two spec numbers differed from the page | Corrected in the claims sheet (−0.033, and 0.70), with a note. Neither is in the lesson |
| Flow stepped only to step 5 at 390 px | Stepped all 16 at 390 and at 1280. Every step draws, the question comes before step 4, the page never scrolls sideways |

### From the claim check

All 3 Must fix and all 11 Should fix are applied.

- **Must 1.** The exception to "never mix models" is now "a family that its vendor declares compatible", with Cohere's and Voyage's sentences. The Voyage embeddings page is in the front matter and the box.
- **Must 2.** "One open model that also gives 384 numbers", not "of the same size".
- **Must 3.** Swiggy card: "the time budget narrowed the choice first: they took the smallest models with good published results that could answer in time."
- **Should 1.** The idea and Go deeper now say the model started from a pretrained model and was then trained further on the pairs. "Nobody showed it Hindi" became "the card lists only English". Glossary entry `contrastive-learning` says "fine-tuned".
- **Should 2.** Shorter vectors: the sizes each vendor documents (Voyage and Cohere 256 and 512, Google 768 or 1,536, OpenAI's example 256).
- **Should 3.** "the top models in the two largest size groups".
- **Should 4.** "Many models, including the one on this page, average what they read", in the text and in the interview answer. The exam rubric follows.
- **Should 5, 6, 11.** OpenAI's link to the Matryoshka paper; "can lower quality"; "each of those prefixes".
- **Should 7, 8.** Gemini links moved to `aistudio.google.com/docs/…`; the `gemini-embedding-001` row gives its shutdown date, 14 May 2028, and the deprecations page is a source.
- **Should 9.** Yelp card: "customer support chatbot"; the user "wouldn't be able to get the right answer"; a CSV file in S3 built into an in-memory store at start; "up to five articles that pass a similarity threshold".
- **Should 10.** Softened or removed: the top 20 to 100; "the oldest" map method; the hub statements, now marked as our reading; "length mostly reflects how much text went in" (twice); the reason given for the negation result; "far too slow" for the Python loop.
- **From the table.** The "normalized to length 1" quotation is credited to Anthropic's guide. Glossary entry `dimension` says "the hosted models in the Embeddings lesson".

### Found in the walk-through

| Finding | Change |
|---|---|
| The reader had to read below the box, scroll up to use it, then scroll down past the list to find the animation | Play is now: instructions and the three things to try, the box, then the search paragraph and the animation directly under it |
| The table's scores were used in Play before the scale was given | One sentence: 1 means "the same", about 0 means "nothing in common" |
| 290 words without anything to do between the last question of The idea and step 1 | The hash comparison was tightened and the "two things are built on this" paragraph moved to the end of Code along |
| "Token" was used in the core with only a glossary link | Explained in place: "a piece of text, roughly a word or part of one". Go deeper explains it again where the Hindi section needs it |
| The Hindi result said the two Hindi sentences "score higher than any pair of English sentences on this page". The stored vectors contain an English pair at 0.89 (the two weather sentences) | Now: higher than any two of the ten English sentences in the map, where the best pair gets about 0.72 (the widget prints 0.72) |
| Two Go deeper questions showed their answer in the next paragraph before the reader had answered | Both now have a reveal, and the numbers follow the cell |
| Experiment numbering after the move | "Experiment 2" is now the two-models one, in the lesson and the exam rubric. A line after Break it points to the Hindi section and the button |
| Predict: the third option had no letter | "C. Both pairs get the same score." |
| Exam rubric 6 expected "hosted models that document 100+ languages", which the lesson does not say | Removed from the rubric |

### Catch-up cards

`vectors`, `dot-product`, `cosine-similarity` and `embedding` were rewritten to stand alone for a reader who never opened this lesson. `vectors` defines length before the table uses it. `dot-product` says what the number is for. `cosine-similarity` defines length in place and ends with "the score ranks things; it is not a percentage". `embedding` says the embedding model is a separate model and gives the negation score (0.70) as the example of "similar is not agrees". All four were rendered in the page at 390 px. The arithmetic is unchanged from what the claim check verified.

## Cells, from a clean state

| Cell | Untouched starter | Solution or plain run | Wrong answers tried |
|---|---|---|---|
| `s1-dot` | Fill the gap, line 5 | Passed | `a[i] + b[i]`, `a[0] * b[0]`: each gets its own message |
| `s2-length` | Fill the gap | Passed (`dot(a, a)` and `sum(x*x for x in a)`) | `sum(a)`, `a[0]*a[1]` |
| `s3-cosine` | Fill the gap | Passed | no brackets, plain dot, one length |
| `s4-nearest` | Fill the gap | Passed | `<` for `>`, `dot` for `cosine` |
| `s5-search` | Fill the gap | Passed | `REAL[d]` (new message), `cosine(q, d)` (raw TypeError, see above), all five returned, `scored[:3]`, a document against itself |
| `b1-cell` | – | 0.70, 0.73, 0.72, 0.16 | |
| `b3-cell` | – | 0.04 weather first, password fourth; with `store = B`, password first at 0.50 | |
| `d0-hindi` (moved) | – | 0.05, 0.11, 0.86, 0.69 | |
| `d1-long` | – | 0.52, 0.30, 0.16, 0.09 | |
| `d2-meanpool` | Fill the gap | Passed | sums without dividing |
| `d3-contrastive` | – | 0.997, 0.705, 1.000; average loss 0.117 | |
| `d4-normalize` | Fill the gap | Passed | multiplied by the length |
| `d5-truncate` | – | Matches the prose row by row | |

Each solution in the file equals its starter with the gaps filled (compared as text). Both "why" panels open after the prediction and the run, and Break it and Code along tick. The full script prints "all checks passed". Console: no errors or warnings. No sideways scroll at 390 px with every panel open and 12 sentences in the map.

## Exam and rubric

Read against the changed lesson. Three rubric edits (questions 1, 3 and 6), listed above. Question 6 (Hindi) is still answerable: its material is now in Go deeper, which the learner reads.

## Not done, and for later stages

- The limit of 12 sentences was kept. Raising it would need the map's labels checked at phone width with more points.
- Automatic playback of the flow was not timed. A first visit with a real download, Safari and Firefox were not tested.
- New source lines for Stage 4 to open: the Voyage embeddings page (its label in the front matter is a description, not a checked title), and the three `aistudio.google.com/docs/…` addresses, all taken from the check file.
- `content/wild.json` and `content/glossary.json` were changed only through `tools/add.py` (two entries each).
