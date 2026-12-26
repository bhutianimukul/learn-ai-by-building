# Exam result: RAG today 3: long context and prompt caching

Date: 2026-12-26. Zero-knowledge learner, lesson only (plus the catch-up cards).

Score: 12 right, 0 partly, 0 wrong. Pass (10 of 12 needed, none wrong on 2, 4 and 10).

| Q | Result | Note |
|---|---|---|
| 1 | right | |
| 2 | right | |
| 3 | right | |
| 4 | right | |
| 5 | right | |
| 6 | right | |
| 7 | right | |
| 8 | right | Could not tell whether the edited page `on-call` was one of the three busy pages: the lesson did not name them. Lesson fixed. |
| 9 | right | |
| 10 | right | Said that Sonnet 5.6's answers were not measured, which is the intended answer. Noted that 18 right and 11 wrong do not add to 30. Lesson now gives the refusals. |
| 11 | right | Noted that the split behind $9,542 is not in the sentence. Lesson fixed. |
| 12 | right | The question named no model and no question length. The learner assumed the ones the rubric uses. Question fixed. |

## Changed after the exam

- Lesson, "What runs on this page": it said the simulation returns the same counts as the real API. No caching request was sent, so it now says only the field names match.
- Lesson, "Step 4": names the three busy pages.
- Lesson, "Is the answer as good?": adds the 1 and 12 refusals.
- Lesson, "Not everybody may read everything": $9,542 is for 15,000 shared tokens of 20,000.
- Exam, question 12: gives the model and the question length.

These changes have not been tested with a new learner.

## Outside claims checked against the vendors' pages

Read on 2026-12-26: Anthropic's pages on pricing, prompt caching and context windows, its article on contextual retrieval, and OpenAI's pricing and prompt caching pages.

- Every price in the lesson's table, including both Haiku 5.5 lists and both GPT-6.2 Sol lists, matches.
- Cache rules match: entries are written only at breakpoints, at most 4 breakpoints, a 20-block lookback, a read renews the lifetime, a 512-token minimum with no error, `max_tokens: 0` pre-warming.
- Haiku 5.5's edge at 100,000 tokens (cached tokens count), OpenAI's at 272,000, and one price across the 1M window for the other Claude models from 4.6 match.
- The "context rot" and "200,000 tokens" quotes match.

Not checked against a live API: no caching request was sent and no model ran. Token counts are characters divided by 4.
