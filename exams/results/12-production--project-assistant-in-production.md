# Exam result: Project: the assistant in production

Run on 2026-12-26. Zero-knowledge learner, lesson only (plus four catch-up cards). Grader: a separate agent, against the exam's rubric.

**Score: 11 right, 1 partly, 0 wrong of 12. Pass** (mark: 10 of 12, none wrong on 1, 3 and 9).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | The check runs after the model; refusals fall from 42% to 0%; made-up answers go out. |
| 2 | Right | Stranger answered, own caller turned away, refuse at start. |
| 3 | Right | Share of refusals, more refusals, the missing ceiling. |
| 4 | Right | $0.25 and $0.33. |
| 5 | Right | No key or text, add refused and release. |
| 6 | Right | 18% rings, 70% does not, 7 against 13.5 minutes and 14 against 1 false alarm. |
| 7 | Right | 7.2 s, 15.6 s, tokens read. The learner noted that the lesson did not say whether the two speeds hold elsewhere. |
| 8 | Right | Trigger, cause, strict start, gate and its limit. |
| 9 | Right | No harm: the incident is simulated and nobody read the answers. |
| 10 | Partly | Numbers and conclusion right. What the comparison leaves out (quality, or that the API runs another model) was not said beside it. |
| 11 | Right | Same path, different check, text and `refused`. |
| 12 | Right | Simulated in the first line, numbers, trigger, cause, two owned actions. |

## Changes

- The comparison with the machine now says that it covers money only: the API price is for another model.
- "5.4 seconds" is now "5.43 seconds on average", which gives the 663 an hour that the code computes.
- "About 68 times" is now "about 70 times". The code's unrounded price gives 67.6, and the printed $0.025 gives 66.8. The script's check was changed to match.
- The two speeds: the lesson now says that they were fitted to one model on one machine, and that another needs its own.
- Exam question 10 and its rubric now use 5.43 s.

Already on the page, checked: nothing was deployed, the incident is simulated, and the `serve` command was not run.

## Sources checked

The lesson had been checked only by its author. Five of its riskiest outside claims were opened at the source on 2026-12-26: Google's four golden signals; its "HTTP 200 success response, but coupled with the wrong content"; and the prices of Claude Haiku 5.5, Claude Sonnet 5.6 and GPT-6 Luna. All held. The script and its assertions were not run.
