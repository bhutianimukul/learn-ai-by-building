# Claims sheet: 11-evals/project-assistant-eval-suite

Written 2026-12-26. All pages opened that day.

## Where the numbers come from

- Replies: the existing recording in `code/_lib/cited_runs.py` (SmolLM2-1.7B-Instruct, greedy, 2026-12-25). No new recording was made.
- Grades: the patterns in that file, written before the model answered. No person labelled the replies one by one. The page says so.
- The judge is the word rule of `cite_check.py`. It is called a stand-in on the page. There is no recording of a model judge on these replies.
- The model-judge numbers (2 of 11 caught, 8 of 8 cleared) are the held-out counts of `does-the-judge-agree`, computed again in the lesson's script.
- `code/11-evals/project-assistant-eval-suite.py` asserts every number. Its `gate` command was run for `rule` (exit code 1) and `check` (exit code 0) in a terminal, not in GitHub Actions.
- The port in the widget was compared with the Python on 108 replies, their failure names, their verdicts and both gates: no difference.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Size of a first set | "20-50 simple tasks drawn from real failures is a great start" | anthropic.com/engineering/demystifying-evals-for-ai-agents, 2026-01-09 |
| How many to read | "We recommend reviewing at least 100 traces." | hamel.dev/blog/posts/evals-faq, modified 2026-11-28 |

## Could not confirm

- How a large current model does as a judge of this assistant. It needs a recording.
- That model judges inside a product also reach 100%: it follows from the construction when the same judge and prompt filter and grade with the same result each time. No outside source is cited.

## Links to lessons that are not written yet

`9-rag/project-document-assistant` and `10-agents/project-assistant-gets-an-agent`.

## Browser list

- `<suite-desk>`: twelve votes by mouse and by keyboard, the focus after a vote, the result with none and with all stopped, "Read them again", 390 px.
- The flow before the recording is loaded (quiet text), with both changes, wide and narrow. Do 12 marks in a row fit at 360 units?
- The link in step 3 to the exercise inside the closed Go deeper.
- The KaTeX line in exercise 1.
