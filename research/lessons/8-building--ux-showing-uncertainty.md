# Claims: Design: showing uncertainty (opened 2026-12-26)

## Outside claims
- PAIR, Explainability + Trust. https://pair.withgoogle.com/chapter/explainability-trust/ (no date on the page): "Clearly indicate what action a user should take under each category of confidence." · "There's always a risk that confidence displays will be distracting, or worse, misinterpreted." · "Numeric confidence indicators are risky because they presume your users have a good baseline understanding of probability." Read in the page's own text.
- Microsoft guidelines. https://www.microsoft.com/en-us/research/blog/guidelines-for-human-ai-interaction-design/ , 2019-02-01. Guideline 2: "Make clear how well the system can do what it can do." / "Help the user understand how often the AI system may make mistakes." Read through a page reader, not in the raw page.
- Ding et al., AAAI 2025. https://arxiv.org/abs/2501.01303 , 2025-01-02, abstract: "a significant increase in trust when citations were present, a result that held true even when the citations were random"; "a significant decrease in trust when participants checked the citations"; "zero, one, or five" citations.
- Kim et al. https://arxiv.org/abs/2405.00623 , v2 2024-05-15, abstract: N=404, medical questions, "a fictional LLM-infused search engine"; first-person expressions "decrease participants' confidence in the system and tendency to agree with the system's answers, while increasing participants' accuracy".

## Ours
- Answers: the recording `rag-citations-abstain`, way without a rule, from `code/_lib/cited_runs.py`. No new recording. All counts are asserted or printed by `code/8-building/ux-showing-uncertainty.py`.
- The limit 3.53 comes from `9-rag/saying-i-dont-know`, chosen there on the practice half. The held-out half has been scored before in that lesson, for refusals, so it is not fresh data.
- The signals (none, go, check) are our reading of three notes. No person was tested, and the page says so in four places.
- "Right" means that the answer holds the fact in the handbook. "Canberra" counts as wrong, because no document says it.

## Could not confirm
- The two studies: abstracts only.
- Whether "2 of 9" is understood better than "22%": not claimed.

## Browser list
- `<three-screens>`: three cards at desktop width, one column at 390 px, no sideways scroll in the table. Limit slider at 0 and 8 (one side of the record says "no answers"). "Is it right?" with the keyboard. The box after a failed load.
- Flow `screen-signals`: follows question and limit. In the narrow layout the "✓ right / ✗ wrong" line under the third card. The question at the last step accepts 0 or 1.
- The two margin or wide hand notes in both themes.
