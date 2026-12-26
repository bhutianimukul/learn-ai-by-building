# Claims sheet: 12-production/the-ai-engineer-interview

Written 2026-12-26. Pages read as raw text.

## Where the numbers come from

`code/_lib/mock_loop.py`: hand-made vectors, four versions each of top-p and attention, four invented traces. `code/12-production/the-ai-engineer-interview.py` asserts the lesson's numbers. The widget holds a copy: 1,600 top-p results and 36 attention tables compared, no difference. No model runs, and the page says so.

## Claims

| Claim | Quote | Source |
|---|---|---|
| OpenAI's process | "Below is an example of what you can expect"; "Formats vary by team and may include: pair coding interviews, take-home projects, technical tests, etc."; "Typically, our candidates go through 4–6 hours of final interviews with 4–6 people over 1–2 days."; "For engineering interviews, we generally look for well-designed solutions to the challenge, high-quality code, optimal performance, and good test coverage." | openai.com/interview-guide, opened 2026-12-26, no date on the page |
| OpenAI on AI tools | "some formats intentionally allow them, while others are designed to assess your independent problem-solving without AI tools" | same |
| Anthropic on AI tools | "Complete these without Claude unless we indicate otherwise."; "This is all you–no AI assistance unless we indicate otherwise."; interview preparation "✅ Encouraged" | anthropic.com/candidate-ai-guidance, opened 2026-12-26, no date on the page |
| Take-home redesigned | "Over 1,000 candidates have completed it"; "When given the same time limit, Claude Opus 4 outperformed most human applicants. That still allowed us to distinguish the strongest candidates—but then Claude Opus 4.5 matched even those."; "I've now iterated through three versions"; "For this take-home, we explicitly indicate otherwise." (AI allowed) | anthropic.com, Designing AI-resistant technical evaluations, "Jan 21, 2026" |
| Mask before softmax | "masking out (setting to −∞) all values in the input of the softmax which correspond to illegal connections" | arXiv 1706.03762, section 3.2.3 |
| Why √d | "We suspect that for large values of d_k, the dot products grow large in magnitude, pushing the softmax function into regions where it has extremely small gradients" | same, section 3.2.1 |
| Top-p | "the smallest set such that" (the definition of the top-p vocabulary) | arXiv 1904.09751 |

Our opinion, marked so on the page: the five moves, "what each round looks at", the plan for two weeks, how to speak about a project, what to say when stuck. No question is attributed to a company. No salary, no number of adverts and no statement about what is usual in the industry.

## Could not confirm

- What companies really ask, how loops differ, what the job pays: no dated primary source looked for beyond the two guides, so nothing is claimed. Exam question 9 checks it.
- The one line with an array library (`softmax(Q @ K.T / sqrt(d) + mask) @ V`) was not run: no NumPy on this machine. The page says so.
- Whether temperature is applied before top-p everywhere: the page says "usually", from this site's sampling lesson.

## Browser list

- `<mock-desk>` at 390 px and wide: four tables, the text field with a wrong entry (error line), both rounds, both themes.
- Set "size" to 0: all scores 0, even weights.
- The flow on a phone: the last step has long numbers in one box.
- Two `<design-canvas>` with their guides on one page.
- KaTeX inside a hand-written formula with `\text{mask}`.
- Links to 3-transformer/self-attention: planned, not written yet.
