# Exam result: LangGraph 1: state, nodes, edges

Date: 2026-12-26. Reader: zero-knowledge learner, lesson only.

**Score: 12 right, 0 partly, 0 wrong. Pass** (pass mark 10, none wrong on 1, 4 and 9).

| Q | Topic | Result |
|---|---|---|
| 1 | The short memory | right |
| 2 | Everything twice | right |
| 3 | Count | right |
| 4 | Two writers | right |
| 5 | The half answer | right |
| 6 | The failed refund | right |
| 7 | The quiet node | right |
| 8 | Overnight | right; reader found no value for a "low" limit |
| 9 | The trap | right |
| 10 | Do we need it? | right; reader found a single prompt not discussed |
| 11 | The list that will not clear | right |
| 12 | Trace | right; reader found no wording of the request |

## Changed in the lesson

- Step 3 now quotes the customer's refund request.
- "What the default limit costs" now says to set the limit low and points to the value in the code (20).
- "What to do", item 5, now says a single model call needs no graph.
- Corrected: `defer=True` goes with separate edges, not with the list form.

The exam is unchanged.

## Outside claims checked

Confirmed against the official docs and the 1.3.6 source: the default limit, what `compile()` does not flag, the list-edge trap, the error for two writers and the unpromised order, `Overwrite`, dropped unknown keys, and the release date. The LangGraph code block matches the docs. LangGraph was not run, and the page says so.
