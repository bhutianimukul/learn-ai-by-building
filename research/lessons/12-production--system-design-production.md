# Claims sheet: 12-production/system-design-production

Written 2026-12-26. Pages read as raw text.

## Where the numbers come from

`code/_lib/tenant_desk.py`: an invented company with 40 customers, and our own numbers for limits, wishes and workers. `code/12-production/system-design-production.py` asserts the lesson's numbers. The widget holds a copy: 252 designs compared with Python, no difference. No model runs, and the page says so.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Two workers of eight: 28 pairs | "there are 28 unique combinations of two workers"; "the scope of impact due to a problem is just 1/28th. That's 7 times better than regular sharding" | aws.amazon.com/builders-library/workload-isolation-using-shuffle-sharding/, 2019-12-05, opened 2026-12-26 |
| Route 53: four of 2,048 | "a total of 2048 virtual name servers"; "We then assign every customer domain to a shuffle shard of four virtual name servers"; "a staggering 730 billion possible shuffle shards" | same |
| Overlap of two at most | "ensure that no customer domain will ever share more than two virtual name servers with any other customer domain" | same |
| What an attack does | "the four virtual name servers assigned to that domain will spike in traffic, but no other customer's domain will notice" | same |
| Why limits per customer | "we want to avoid failing some number of requests across all tenants in response to an unplanned load increase from a single tenant"; "the service might have had plenty of capacity to serve those requests" | aws.amazon.com/builders-library/fairness-in-multi-tenant-systems/, 2020-11-13, opened 2026-12-26 |
| Vendor limits are no promise | "maximum allowed usage, not guaranteed minimums" | platform.claude.com/docs/en/api/rate-limits, opened 2026-12-26 |
| Limits belong to the organization, workspaces can get their own; cached input does not count | "default ITPM rate limits count only uncached input tokens" | same |
| Vendor's prompt cache: who shares it | isolated by organization; by workspace on the Claude API, Claude Platform on AWS and Foundry; Bedrock and Google by organization only | platform.claude.com/docs/en/build-with-claude/prompt-caching, opened 2026-12-26 |
| A shared cache can be heard | "if the cache is shared across users, an attacker could identify cached prompts from fast API response times"; "global cache sharing across users in seven API providers, including OpenAI" | arXiv 2502.07776 (ICML 2025), abstract |

Our opinion: "list what they share, and decide what happens when one takes too much", the choice of four groups over mixed pairs, the order of the rollout, the order of one request's path, the scoring guide.

Checked a second time on 2026-12-26 against the pages: the vendor limit quote, the Haiku 5.5 Start tier numbers, cache isolation by platform, the paper's abstract, and the AWS shuffle sharding and fairness quotes. All hold.

## Could not confirm

- Whether the providers in the paper still share caches across users today: the paper is from 2025 and the page dates it.
- What the shuffle-sharding page says about results in production in numbers: it gives none that we use.
- The statement that a queue for each customer, served in turn, comes close to max-min fairness is textbook knowledge. No page was opened for it.

## Browser list

- `<tenant-desk>` at 390 px and wide: three charts of shares, both themes, the slider at both ends.
- The flow `share-the-limit` with each rule chosen in the desk.
- Two `<design-canvas>`-size blocks and the scoring guide before and after the design.
- The wild card with `ask`: the question first, then the answer.
