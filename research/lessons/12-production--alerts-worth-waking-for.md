# Claims sheet: 12-production/alerts-worth-waking-for

Written 2026-12-26. All pages opened that day and read as raw text, not through a summary.

## Where the numbers come from

Traffic, failures and wrong answers come from `code/_lib/slo.py`, a simulation. No service was measured and no model ran. All printed numbers, and the answers to harder exercises 1 and 2, are asserted in `code/12-production/alerts-worth-waking-for.py`. The JavaScript copy in `widgets/alerts-worth-waking-for.js` gave the same firing times, burn rates and budget shares for 300 random settings.

Ours, and marked as ours on the page: the targets 99.5% and 90%, the rule "more than 30 in 100 wrong", the three-question test (shortened from the SRE book), the judge that misses a fifth and fails 5 in 100 good answers.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Burn rate | "is how fast, relative to the SLO, the service consumes the error budget" | sre.google/workbook/alerting-on-slos/ |
| Short window | "A good guideline is to make the short window 1/12 the duration of the long window" | same |
| 14.4, 6, 1 and 2%, 5%, 10% | Tables 5-6 and 5-8; "reasonable starting numbers for paging"; "depend on the service and the baseline page load" | same |
| A 90% target never pages | "Because a 100% outage consumes only 1.4% of the budget in that hour, this alert could never fire." | same |
| Do not use a fixed wait | "a 100% outage alerts after one hour, the same detection time as a 0.2% outage" | same |
| Quiet services | artificial traffic, combine services, change the product, lower the SLO or lengthen the window | same, section on low-traffic services |
| Not 100% | "100% reliability is the wrong target" | sre.google/workbook/implementing-slos/ |
| Indicator, budget, policy | good events divided by total events; 100% minus the SLO; a written policy, a production freeze | same |
| 200 with wrong content is an error | "implicitly (for example, an HTTP 200 success response, but coupled with the wrong content)" | sre.google/sre-book/monitoring-distributed-systems/ |
| The questions before a page | "Does this alert definitely indicate that users are being negatively affected?"; "Is that action urgent, or could it wait until morning?"; "If a page merely merits a robotic response, it shouldn't be a page." | same |
| At most 2 incidents a shift | "the maximum number of incidents per day is 2 per 12-hour on-call shift"; "likely median value of 0"; 6 hours per incident | sre.google/sre-book/being-on-call/ |
| Wild card: what happened | "Between August and early September, three infrastructure bugs intermittently degraded Claude's response quality" | anthropic.com/engineering/a-postmortem-of-three-recent-issues, 2025-09-17 |
| Wild card: how many | about 0.8% of Sonnet 4 requests at first, 16% at the worst hour on August 31 | same |
| Wild card: why it was hard to see | "The evaluations we ran simply didn't capture the degradation users were reporting, in part because Claude often recovers well from isolated mistakes"; "we relied too heavily on noisy evaluations" | same |
| Wild card: what changed | "we will run them continuously on true production systems" | same |

## Could not confirm

- The postmortem does not say which alerts existed, what they measured or which status codes were returned. The card does not claim it.
- "A model that is right 99.9% of the time is hard to find" is our judgment, without a source.
- Any published quality target of a company that serves a model. None was looked for beyond the pages above.

## Browser list

- `<burn-lab>`: starts at 99.5%, 20 in 100, 90 minutes; page at minute 22, over at 94. At 7 in 100 no page, at 8 a page at minute 54. At 90% and 100 in 100 no rule fires.
- The two labels under the chart at a short incident (1 to 40 minutes) and at 180 minutes, at 390 px.
- The three hand notes and the summary note: text inside the drawing in the handwriting font.
- Flow `one-page` after changing the values above it; the path without a page has fewer steps.
