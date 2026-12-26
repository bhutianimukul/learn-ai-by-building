# Claims sheet: 12-production/working-on-an-ai-team

Written 2026-12-26. Pages read as raw text unless noted.

## Where the numbers come from

`code/_lib/team_weeks.py`, a simulation without randomness. Shop, failures, days, effects and the two surprises are invented, and the page says so. `code/12-production/working-on-an-ai-team.py` asserts the lesson's numbers. The widget holds a copy: 64 settings compared (habit, order, every subset of the team), no difference.

The surprises were written in on purpose, so "reading wins" follows from the assumptions. The page says this in Break it 1. In a world without surprises both habits end at 919, and the team that reads once gets there earlier (last part of the script, harder exercise 1).

## Claims

| Claim | Quote | Source |
|---|---|---|
| 80% after 1 month, 95% after 4 more | "It took LinkedIn 1 month to achieve 80% of the experience they wanted, and an additional 4 months to surpass 95%. The initial success made them grossly underestimate how challenging it is to improve the product, especially around hallucinations." | huyenchip.com, Common pitfalls, 2025-01-16 |
| Daily reading | "The teams with the best products I've seen all have human evaluation to supplement their automated evaluation. Every day, they have human experts evaluate a subset of their application's outputs, which can be anywhere from 30 - 1000 examples." | same |
| Five common roles | "The ML Engineer trains and deploys prediction models."; "The Data Scientist is a blanket term used to describe all of the roles above." | fullstackdeeplearning.com, Lecture 8, "Published September 26, 2022" |
| Projects stall | "progress on ML projects is unpredictable over time, even when the effort expended grows considerably. It's very common for projects to stall for extended periods of time." | same |
| Order of roles | "First, focus on building a product. This might include an AI engineer, but it doesn't have to."; "MLEs are really good at this (though AI engineers can pick them up too)"; "you need a domain expert at all times" | applied-llms.org, section 2.4.4, "June 8, 2024" |
| The trap | "We've consulted with more than a dozen companies on AI products and have consistently observed that they fall into the trap of believing that "AI Engineering is all you need."" | same |
| Promise a decision | "At the end of three months, if it works out, then we move it to production. At any step of the way, if it doesn't work out, we pivot." (Eugene Yan, quoted) | hamel.dev, field guide, March 24, 2025 |
| Five causes | "Leadership-driven failures", "Data-driven failures", "Bottom-up–driven failures", "Underinvestment in infrastructure", "Immature technology"; "we interviewed 65 experienced data scientists and engineers" | rand.org RRA2680-1, "Published Aug 13, 2024" |

Our own, and marked so on the page: the seven jobs, the evidence for each stage, the weekly hour, the recommendation about where people sit, the third column of the table of roles.

## Could not confirm

- RAND: curl got a 403 today, so the causes and quotes come through a page reader. The scope limit (projects that only prompt a model were left out) comes from this site's earlier reading, recorded in `content/resources.json` and used in 8-building/is-this-worth-building.
- PLAN.md names chapter 1 of Huyen's AI Engineering. The book is paid and was not read. The lesson uses her free post of January 2025 instead and lists the book as a resource only.
- LinkedIn's own account of the months was not opened today.
- No source found for how much a reading rhythm improves a real product. Exam question 9 checks that no reader takes the simulation for one.

## Browser list

- `<team-weeks>` at 390 px and wide: toggle groups wrap, slider by keyboard, both themes, the dashed line hidden behind the solid one at the start.
- Remove all four people: "Nothing left on the list that this team can fix."
- The flow for week 5 with "every week" and "only once": the bars "not on the list", the ranking on a phone (long sums at x = 136), the boxes of the five days.
