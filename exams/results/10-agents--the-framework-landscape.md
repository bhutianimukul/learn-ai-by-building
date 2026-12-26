# Exam result: 10-agents/the-framework-landscape

Date: 2026-12-26. Zero-knowledge learner, lesson only.

**Score: 11 right, 1 partly, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 2, 5 and 10).

| Q | Score | Note |
|---|---|---|
| 1 | right | Order and both meanings. |
| 2 | right | Own template, its size, and how to show it. The size the lesson gave was wrong, see below. |
| 3 | right | Live list, deep copy, shallow copy explained. |
| 4 | right | |
| 5 | right | All three parts. The lesson did not say what to do with a forced answer; now it does. |
| 6 | right | |
| 7 | right | |
| 8 | right | |
| 9 | right | |
| 10 | right | The learner marked it "not taught", which is the expected answer: the lesson cannot say. |
| 11 | right | |
| 12 | partly | No message counts for the smolagents stand-in with the parcel service down. The lesson did not give them. |

## Changed

- Question 12: the lesson now gives the message counts of both stand-ins with the parcel service down.
- Question 5: one sentence on testing the state, handing the case to a person, and why a higher limit is not enough.
- Question 10: the table now says that none of the frameworks was run and that there are no figures on reliability or popularity.
- Prompt size corrected in the lesson, widget, summary note, code comment, rubric and claims sheet: 598 words and 3,778 characters (was 600 and 3,986, which counted the file's key and indent), and 1,380 words for the `CodeAgent` (was 1,382).

## Checked against sources

- "No framework runs here" and "We did not run this code" are both on the page.
- Latest version, its date, the 90-day release count and the listed major dates of all 17 packages match PyPI and npm.
- smolagents 1.26.2: the extra call at the limit, plain output by default, step default of 20, retry advice.
- Strands 1.71.0: no default limit, `limit_turns` with no exception, tool error text, Bedrock as default provider.
- The READMEs of AutoGen, Semantic Kernel and LlamaIndex, and the telemetry statements of CrewAI and Agno.
