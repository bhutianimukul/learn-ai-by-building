# Claims sheet: 12-production/incident-drill

Written 2026-12-26. Pages read as raw text.

## Where the numbers come from

`code/_lib/drill_desk.py`, a seeded simulation. Shop, prices, faults, durations and verdicts are invented, and the page says so. `code/12-production/incident-drill.py` asserts the numbers of the lesson. The widget holds a copy. A script compared 86,400 rows (3 incidents, 5 fixes, 2 fix times): no difference.

The seed of incident B was chosen after a look at 39 seeds: in 37 of them the start rule gives 11:40, in one 11:30 and in one 12:00. We took a typical one. With 120 graded answers per ten minutes the rule can miss a drop of 14 points by ten or twenty minutes.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Stop the harm first, keep the evidence | "Stopping the bleeding should be your first priority"; "doesn't preclude taking steps to preserve evidence of what's going wrong, such as logs" | sre.google, Effective Troubleshooting |
| Look at recent changes | "Recent changes to a system can be a productive place to start identifying what's going wrong." | same |
| The trap | "Hunting down spurious correlations that are actually coincidences or are correlated with shared causes." | same |
| Causes in the plural, without blame | "all contributing root cause(s) are well understood"; "without indicting any individual or team for bad or inappropriate behavior" | sre.google, Postmortem Culture |
| People and systems | "You can't "fix" people, but you can fix systems and processes to better support people making the right choices" | same |
| When to write one | "User-visible downtime or degradation beyond a certain threshold", "Data loss of any kind", "On-call engineer intervention (release rollback, rerouting of traffic, etc.)", "A resolution time above some threshold", "A monitoring failure (which usually implies manual incident discovery)" | same |
| Wheel of Misfortune | "a previous postmortem is reenacted with a cast of engineers playing roles as laid out in the postmortem" | same; also chapter 28 |
| Action items have a type and an owner | table with the columns Action Item, Type, Owner, Bug; types mitigate, prevent, process, other | sre.google, Example Postmortem |
| Owners | "Actions items without clear owners are less likely to be resolved."; "It's better to have a single owner and multiple collaborators." | sre.google, Workbook, Postmortem Culture |
| Names of the token counts | `gen_ai.usage.cache_read.input_tokens`, `gen_ai.usage.input_tokens` | opentelemetry.io, registry of attributes, gen-ai |

The split (what a group did, minus rows now × its usual mean) and the start rule (twice the largest distance in the first hour, two points in a row) are our own simple versions. The page does not claim that they are standard.

## Could not confirm

- How often any of these three faults happens in real services. The page makes no claim, and exam question 9 checks that.
- No original source looked up for the four-factor split of cost. It is arithmetic.

## Browser list

- `<drill-room>` at 390 px and wide: graph labels "noticed" and "fix" in incident C (15 minutes apart), the two traces below each other on a phone, button groups by keyboard, both themes.
- The flow for A, B and C with no fix, a wrong fix and the right one, on both widths.
- `<design-canvas>` with `<scoring-guide>` inside Code along: the guide opens only after text was entered.
- Step 4 runs three simulations plus three more in the check. It is the slowest cell.
- The `ask` wild card is shared with the prompt versioning lesson.
