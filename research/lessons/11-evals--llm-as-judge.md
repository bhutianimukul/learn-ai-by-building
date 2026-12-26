# Claims sheet: 11-evals/llm-as-judge

Checked 2026-12-26. Every quote was found in the page's own text on that day.

## Our data

- 112 verdicts: `recordings/judge-verdicts.json` (the prompts), recorded with `tools/record.mjs`. HuggingFaceTB/SmolLM2-1.7B-Instruct, revision 31b70e2e869a7173562077fd711b654946d38674, dtype q4f16, greedy, @huggingface/transformers 4.3.2, GitHub Actions runner, CPU (Intel Xeon 6973P-C, 4 threads), 2026-12-25. Replies and the two raw scores are copied to `code/_lib/judge_runs.py`. A script compared the copy with the runner's file: equal.
- The replies under judgment and our labels: `code/_lib/error_notes.py`. 48 and 32 replies, 29 and 19 different ones. This lesson uses the 29.
- We had read and labelled the 19 held-out replies for an earlier lesson before the rubric was written. No verdict on them was seen before both prompts were fixed. The lesson says so.
- Mean input tokens 214 (bare) and 601 (full), over all 48 cases of each prompt.
- The rubric and the examples were added together. No recording separates them.
- The six judge replies in Experiment 2 and the five in step 2 are typed by us.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| 1 to 5 is unclear | "What makes something a 3 versus a 4? Nobody knows, and different evaluators often interpret these scales differently." | hamel.dev/blog/posts/llm-judge/, 2024-10-29, modified 2026-09-01 |
| Reasons in examples | "detailed enough that a new employee could understand it. Being too terse is a common mistake." | same |
| One judge per failure | "The most common mistake people make is directing their LLM judge to catch too many different kinds of errors at once." | hamel.dev/blog/posts/evals-faq/, 2026-09-18, modified 2026-11-28 |
| Strong model first | "start with the most capable models available to establish strong alignment with human judgments. You can optimize for cost later" | same |
| Same model as judge | "is usually fine because the judge is doing a different task than your main LLM pipeline" | same |
| Code first | "We recommend choosing deterministic graders where possible, LLM graders where necessary or for additional flexibility" | anthropic.com/engineering/demystifying-evals-for-ai-agents, 2026-01-09 |
| A way out | "providing an instruction to return “Unknown” when it doesn’t have enough information" | same |
| Vague rubrics | "vague rubrics produce inconsistent judgments" | same |
| Reason before score | "Use a grader model with thinking on, so that it reasons before it produces an evaluation score." | platform.claude.com/docs/en/test-and-evaluate/develop-tests, opened 2026-12-26 |
| Over 80% agreement | "achieving over 80% agreement, the same level of agreement between humans" | Zheng et al., arxiv.org/abs/2306.05685, v4, 2023-12-24 |
| Swap table | Table 2, prompt "default": 23.8 / 75.0, 46.2 / 50.0, 65.0 / 30.0 | same, section 3.3 |
| Swap rule | "call a judge twice by swapping the order of two answers and only declare a win when an answer is preferred in both orders" | same, section 3.4 |
| Length | Table 3: 91.3%, 91.3%, 8.7% on 23 answers | same |
| Own style | "our study cannot determine whether the models exhibit a self-enhancement bias" | same |
| Led by the answer | Table 4: 14/20 default, 3/20 with a reference, on 10 math questions | same |

## Ours, not sourced

- "The judge reacts to the sound of a refusal" is a guess, and the lesson calls it one.
- The order of improvements, the table of mistakes, the production list.

## Could not confirm

- How a larger model does on these 29 replies: not run.
- Which hosted APIs show token scores today: the lesson only says "many do not, or only for some models". Not checked per vendor.
- Whether reasoning before the verdict would help this model: not recorded.

## Browser list

- `<judge-bench>` at 390 px and wide: both prompts, all squares by keyboard, the details element with the full prompt.
- Flow `one-verdict` at 390 px: the stack of six parts (rubric prompt), the wrapped reply text for `v1-09` and `v1-01`, the two bars.
- Step 1: the page and terminal must build the same prompt. A changed character gives the LookupError message.
- Notes: text stays inside each SVG in the handwriting font.
