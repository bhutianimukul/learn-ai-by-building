# Claims sheet: 5-training/should-you-fine-tune

Written 2026-12-26. Every page below was opened on that date and read as plain text.

## Where the numbers come from

The three jobs, their failures, volumes and prices are invented; the page says so. The checklist, bills, small classifier and learning curve are in `code/_lib/tune_or_not.py`, and every number is asserted in `code/5-training/should-you-fine-tune.py`. No language model was run. No cell uses NumPy. The JavaScript copy in `widgets/should-you-fine-tune.js` was compared with the Python on 400 random jobs (answer, bill, payback): all equal.

## Claims and sources

| Claim in the lesson | Quote | Source |
|---|---|---|
| Two kinds of repair | "You need to optimize for context when 1) the model lacks contextual knowledge because it wasn't in its training set, 2) its knowledge is out of date, or 3) it requires knowledge of proprietary information." "You need to optimize the LLM when 1) the model is producing inconsistent results with incorrect formatting, 2) the tone or style of speech is not correct, or 3) the reasoning is not being followed consistently." | https://developers.openai.com/api/docs/guides/optimizing-llm-accuracy |
| The exam comparison | "This is learned memory"; "You have the textbook with you" | same |
| Two reasons to tune | "To improve model accuracy on a specific task"; "To improve model efficiency: Achieve the same accuracy for less tokens or by using a smaller model." | same |
| Icelandic scores | "1 gpt-4 with zero-shot 62 / 2 gpt-4 with 3 few-shot examples 70 / 3 gpt-3.5-turbo fine-tuned with 1000 examples 78 / 4 gpt-4 fine-tuned with 1000 examples 87"; "RAG actually decreased accuracy, dropping four points from our GPT-4 fine-tuned model to 83" | same |
| Its own warning | "Historical case study… To compare zero-shot and few-shot prompts with a current model, run both on the same evaluation set." | same |
| The typical path | "Prepare a dataset of 50+ examples and fine-tune a model to increase consistency" | same |
| Not exclusive | "These two optimization methods are additive, not exclusive" | same |
| Rows as in production | "your fine-tuning examples must exactly represent what the model will see in the real world" | same |
| Retrieval against tuning | "RAG consistently outperforms it, both for existing knowledge encountered during training and entirely new knowledge" | https://arxiv.org/abs/2312.05934 (abstract) |
| New facts and made-up answers | "learned significantly slower"; "they linearly increase the model's tendency to hallucinate" | https://arxiv.org/abs/2405.05904 (abstract) |
| Data is the hard part | "finetuning is easy, but getting data for finetuning is hard" | https://github.com/chiphuyen/aie-book/blob/main/chapter-summaries.md, chapter 7 |
| Learning curve figure | "The performance gain curve with different dataset sizes can help you estimate the impact of additional training examples" | same, figure 8-3 |
| Closed fine-tuning | "shut down on December 15, 2026"; "use each fine-tuned model for inference until its base model shuts down" | https://developers.openai.com/api/docs/deprecations |

## Could not confirm

- The book itself was not opened, only its public chapter summaries.
- The full text of the two papers was not read, and the page says so.
- The 1,000 rows, the 12 months and the times in "Why the order is the order" are our own choices, and the page says so.

## Browser list

1. `<tune-desk>` at 390 px and wide: sliders and checkboxes by keyboard, the long select labels, both themes.
2. The flow `tune-checklist` for all three jobs and with the cache ticked; the question at stop 3; text beside the boxes in the narrow layout ("in 5.3 months" next to "go on").
3. Time of Harder 2 in Pyodide (0.3 s in terminal Python).
4. Hand notes and summary note stay inside their pictures.
