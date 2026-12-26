# Exam result: Scale 1: GPU serving and autoscaling

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

**Score: 11 right, 1 partly, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 2, 3 and 9).

| Question | Result | Note |
|---|---|---|
| 1. Size it | right | |
| 2. The gap | right | |
| 3. Sawtooth | right | |
| 4. One step at a time | right | |
| 5. A dashboard | right | |
| 6. Down | right | |
| 7. The setting that does nothing | right | |
| 8. The floor | right | |
| 9. The trap | right | Said that the lesson does not give either number, and that the configuration was not run. |
| 10. The calendar | right | |
| 11. Follow one rush | partly | No times for the new GPUs becoming ready, the line emptying or the fall to 5. These values were only in the widget and in code output. |
| 12. Fifteen minutes | right | |

## Changed

- Lesson, after step 3: the rush with one warm GPU is now told in the text, minute by minute, with numbers from the lesson's code.
- Lesson, check message of the scheduling exercise: "9:50" read as a clock time. It now says 9 minutes and 50 seconds into the hour.

## Outside claims checked at their sources

KEDA cooldown period and single-value query, Kubernetes autoscaler defaults, Google's autoscaling guide, vLLM metric names and preemption, the vLLM production stack tutorial, and the company's cold-start numbers. All hold. The configuration file was not run, and the page says so.
