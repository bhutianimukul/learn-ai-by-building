# Claims sheet: 11-evals/synthetic-eval-data

Checked 2026-12-26. Every quote below was found in the page's text on that day.

## Our data

- `code/_lib/synthetic_batch.py`: 18 messages, a scripted stand-in with six planted faults (g04, g07, g08, g10, g13, g18) and one false alarm of the code check (g05). The reading of situations (`TRUTH`) and the 15 pairs of twins (`TWINS`) are ours, one reader.
- The 30 older questions and their verdicts are from `code/_lib/golden_cases.py`. The verdicts stand for recorded replies of SmolLM2-1.7B-Instruct.
- No reply exists for the 18 new messages, so the lesson gives no score of any real model on them.
- `widgets/synthetic-eval-data.js` was compared with the Python on 400 random reviews, all flags and 864 overlaps: no difference.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Unplanned requests | "A common mistake is prompting an LLM to "give me test queries" without structure, resulting in generic, repetitive outputs." | hamel.dev/blog/posts/evals-faq/, 2026-09-18, modified 2026-11-28 |
| 20 by hand | "Write 20 tuples by hand. Each tuple selects one value from each dimension." | same |
| Separate prompt | "In a separate prompt, turn each tuple into natural language" | same |
| Not a rate | "Synthetic data cannot tell you how common a failure is in production." | same |
| Where it fails | Headings "Complex domain-specific content", "Low-resource languages or dialects", "When validation is impossible", "High-stakes domains", "Underrepresented user groups" | same |
| Inputs only | "we are only using LLMs to generate the user inputs, not the LLM responses or internal system behavior" | hamel.dev/blog/posts/llm-judge/, 2024-10-29, modified 2026-09-01 |
| Self-Instruct review | "we randomly sample 200 instructions"; "an expert annotator (author of this work)"; table 2: 92%, 79%, 58%, all fields valid 54% | ar5iv.labs.arxiv.org/html/2212.10560, section 3.3 |
| Self-Instruct filter | "a new instruction is added to the task pool only when its ROUGE-L similarity with any existing instruction is less than 0.7" | same |
| Prices | $0.10 input and $0.50 output per million tokens, Claude Haiku 5.5 (prompts up to 100,000 tokens) and GPT-6 Luna | platform.claude.com pricing page; developers.openai.com GPT-6 Luna page |

## Could not confirm

- How often a current model misses the row it was asked for. No key, no recording. The lesson says so.
- How the book by Shankar and Husain treats this. Not opened.
- A company's own page about its synthetic test inputs that is good enough for a wild card. None added.

## Browser list

1. `batch-desk` at 390 px and wide, both themes: six rows, three columns, nothing scrolls sideways, the topic names wrap.
2. Tap a message, move it, throw it out: count, open rows and score change. "Start again" resets. The focus stays on the pressed button.
3. "Run the code checks" marks g05, g07, g10 and g13. "Test a help desk that never errs" shows 15 of 18 at the start and 15 of 15 after the review of step 4.
4. The flow follows the desk, with two messages side by side in one cell after a move. All messages thrown out: the quiet line. The question takes its number.
5. Keyboard: Tab reaches every cell and the four decisions. Reduced motion: still frames.
6. The formula 18 × (1 − (17/18)ⁿ) shows as plain text. Dollar amounts in the cost box stay text.
7. The optional cell with a real key.
