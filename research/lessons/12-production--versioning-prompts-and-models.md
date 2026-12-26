# Claims sheet: 12-production/versioning-prompts-and-models

Written 2026-12-26. All pages opened that day and read as raw text.

## Where the numbers come from

The 20 days are `twenty_days(seed=12)` in `code/_lib/releases.py`, a simulation with a stand-in for the model. Its chances (88, −10, +6, −18) and the names `vendor-m-1`, `vendor-m-2` are invented, and the page says so. `code/12-production/versioning-prompts-and-models.py` prints and asserts every number in the lesson. The widget's port gave identical results for 115,200 answers (40 seeds).

The retirement dates in `CALENDAR` are copied from the pages below.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Gemini 4 Argon is rerouted | "Effective December 15, 2026, API requests to `gemini-4-argon` from existing projects automatically route to `gemini-4-carbon` at Gemini Carbon rates. New projects cannot call `gemini-4-argon`." Release date October 13, 2026, shutdown date December 15, 2026 | aistudio.google.com/docs/deprecations |
| Google's dates | "shutdown dates listed in the table indicate the earliest possible dates on which a model might be retired" | same |
| Anthropic, after retirement | "Requests to retired models fail." / "the Messages API returns a 404 `not_found_error`" | platform.claude.com/docs/en/about-claude/model-deprecations |
| Anthropic, notice | "For publicly released models, Anthropic gives at least 60 days’ notice before retirement." Emails go to "customers with active deployments" | same |
| Anthropic, dates | opus-4-5-20251101: deprecated Nov 23 2026, ends Jan 22 2027. sonnet-4-5-20250929: Sep 30 to Nov 30 2026. haiku-4-5-20251001: Active, "Not sooner than October 15, 2026". haiku-5-5: "Not sooner than October 7, 2027" | same, status table |
| Partner platforms | "set their own retirement schedules" | same |
| Sampling parameters removed | "Removed in API version `2026-10-21`", "Returns a 400 error" | same, API parameter deprecations |
| Ids are pins | "Each Claude model ID identifies a pinned version of the model." Dateless ids from the 4.6 generation are snapshots | …/models/model-ids-and-versions |
| Infrastructure can change behaviour | "Occasionally, infrastructure updates produce minor differences in observable behavior even when the model ID and weights have not changed." | same |
| OpenAI, notice | "Generally available models: At least 6 months", specialised variants "At least 3 months", preview "such as 2 weeks" | developers.openai.com/api/docs/deprecations |
| OpenAI, gpt-4.1 and gpt-4o | Notice Oct 14 2026, shutdown Jan 14 2027 (with their mini versions) | same, table |
| OpenAI, gpt-5.1-2025-11-13 | Notice Oct 1 2026, shutdown Apr 1 2027 | same, table |
| OpenAI, shutdown | "The model no longer accepts requests through the standard API." | same |
| OpenAI, CI check | "Check `shutdown_date` for both your current model and its proposed replacement." | same, best practices |
| OpenAI, evals | "Look for model IDs in your eval assertions, including nested ones." | same, migration guidance |
| OpenAI, baseline | "If the old model has shut down, use saved outputs, timings, and usage as your baseline." | same |
| OpenAI, pinning | "Pinning your production applications to specific model snapshots (like `gpt-4.1-2025-04-14` for example)" | …/guides/prompt-engineering |

## Could not confirm

- What the model field of a Gemini reply says after a reroute. The lesson says it did not test this.
- Why OpenAI gave `gpt-4.1` three months when the page promises six for generally available models. Said on the page.
- 180 days as "6 months" and 30 days of lead time are our simplifications.

## Browser list

- `<release-lab>` at 390 px: the facts list becomes one column, the marks r3 and r4 under the bars do not overlap (they are 5 days apart), buttons wrap.
- The slider announces a date (aria-valuetext) and the sentence below the list is announced.
- The flow at both widths for the four preset answers: text inside boxes, r1 to r4 in one row, red outline on fields that differ.
- "or" values show in the error colour and are still understood without colour.
