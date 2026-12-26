# Claims sheet: 12-production/project-assistant-in-production

Written 2026-12-26. Pages read as raw text.

## Where the numbers come from

- `code/_lib/live_desk.py`. The replies: 36 recorded ones of SmolLM2-1.7B-Instruct in `cited_runs.py`. No new recording.
- The two speeds: 30 calls, the way "rag" in `rag_or_not_runs.py`. TIMED is a copy, and the script asserts that it still equals the source.
- Estimated: tokens of the 36 questions (characters / 4). Computed: their seconds. Both are said on the page and in the report.
- Simulated: the day, the releases, the incident. "r1 is back five minutes after the alarm" and "$0.20 an hour" are assumptions, marked so.
- `code/12-production/project-assistant-in-production.py` asserts the numbers in the lesson. The widget holds a copy of the simulation: 108 calls and 240 days compared with Python, no difference.
- Uses `assistant_suite.py`, which belongs to 11-evals/project-assistant-eval-suite. If its cases or its `failure` change, run the script again.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Four golden signals | "The four golden signals of monitoring are latency, traffic, errors, and saturation" | sre.google/sre-book/monitoring-distributed-systems/, opened 2026-12-26 |
| A 200 can be an error | "an HTTP 200 success response, but coupled with the wrong content" | same |
| Form of a postmortem | impact, root causes, trigger, detection, action items with type and owner, timeline | sre.google/sre-book/example-postmortem/, opened 2026-12-26 |
| Haiku 5.5: $0.10 / $0.50 | "Claude Haiku 5.5 (for prompts up to 100,000 tokens)", $0.10 / MTok in, $0.50 / MTok out | platform.claude.com/docs/en/about-claude/pricing, opened 2026-12-26 |
| Sonnet 5.6: $2 / $10 | "Claude Sonnet 5.6", $2 / MTok in, $10 / MTok out | same |
| GPT-6 Luna: $0.10 / $0.50 | the price table of the model page | developers.openai.com/api/docs/models/gpt-6-luna, opened 2026-12-26 |

Our opinion: "a service is in production when it can tell you that it has become worse", the table of signals, the limits 20% and 70%, the list "What we expect to last".

## Could not confirm

- `serve` (Python's built-in server) was not run, and nothing was put in a container or deployed. The page says so. The WSGI application behind it was called in process: 200, 401, 422 and 400 as expected.
- Whether a refusal share works as an alarm in a real service: no dated source looked for. The page says that a changing mix of questions moves it.
- How other models count these prompts: the dollars use our token estimate, and the page says so.

## Browser list

- `<watch-desk>` at 390 px and wide: the line, the release mark, the alarm mark, both themes.
- r3 with "Too few refusals": the text must say that it never rings. Then "Both sides".
- The flow `one-live-question` follows the release chosen in the desk.
- `<design-canvas id="pm-live" sketch="no">` and its guide.
- Eight libraries load for each cell: the first run on a phone may be slow.
