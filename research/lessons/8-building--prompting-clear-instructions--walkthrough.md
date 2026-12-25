# Walk-through: 8-building/prompting-clear-instructions

Stage 3, 2026-12-25. Done in the preview browser at 1280 and 390 px, as a senior engineer who knows no machine learning. Files changed: the lesson, `widgets/prompting-clear-instructions.js`, `code/_lib/prompt_runs.py`, `code/8-building/prompting-clear-instructions.py`, the exam, and this lesson's entries in `content/wild.json`, `content/resources.json` and `content/glossary.json`. The summary note and the claims sheet were read and left as they were.

The stage was interrupted once, when the disk was full. No edit had been written before the interruption: the lesson still had every mismatch from the build report. All the work below was done after it, and every content JSON file parses.

## Core reading time

**About 19 minutes (18 to 20).** Before: about 23 to 24 by my count.

| Part | Words read | Doing |
|---|---|---|
| Opening and "What runs on this page" | 230 | nothing |
| Predict | 145 | one answer, 0.5 min |
| Play | 265 | three tasks in the box, 1.5 min; the flow, 7 steps with two questions, 1.5 min |
| The idea | 415 | nothing |
| Code along | 315 | three gaps: 1.5, 2 and 1.5 min |
| Break it | 455 | two predictions and two runs, 1.5 min |

That is about 1,830 words (8 minutes at 230 words a minute) and about 10.5 minutes of doing. Not counted: 116 words of hints, and the two catch-up cards in the core, which open for a reader who skipped the lessons they point to.

How it got there:

1. **`build_prompt` moved from Code along to Go deeper**, into "Tags mark the data and do not protect it", as an exercise with the same check. Code along is now three steps: checks, score, compare. The cell ids did not change (`s2-checks`, `s3-score`, `s4-compare`, `s1-build`), only their titles and the headings. The glossary anchors for `delimiter` and `regression` follow the new headings.
2. **The second number question in The idea (`p-v1`) became prose.** It asked for v1's score, which the box in Play had already shown.
3. **"Where the comparison with a contract stops" moved to the start of Go deeper**, as the author suggested.
4. **"What runs on this page" went from four bullets to three.** The sentence about the stand-in moved to the optional key cell, where the reader meets the stand-in.

## The author's statement about the recording

From the author's notes, without timestamps:

- The held-out inputs were written after all runs on the main six. No prompt, input or rule was changed after their results were seen.
- 14 wordings were tried on the 1.7B model. Two are not in the lesson: a second no-fit wording (5 of 6), and tags together with a system prompt (it copied the reports).
- Before that, eight other wordings were tried on a 360M model, and a task about order numbers was abandoned.

The lesson now says the first and the third point to the reader, in "Six inputs are not the world": the held-out sentence, and a third caution that the five edits shown were chosen from 14 wordings after eight on a smaller model.

## Builder's findings

| Item | What was done |
|---|---|
| 1 Code along intro quotes a Python error the page does not show | "If a gap is still there, the cell tells you which line it is on." |
| 2 "made them longer" | "five titles are now over 8 words, up from three" |
| 3 "four real bug reports included" | "all five bug reports included" |
| 4 "Every reply in this box is from the recording" | The builder's wording, in a new opening paragraph of Play |
| Play gives away two later questions | The numbers "2, 0, 4, 5, 5, 3" are gone from Play. Task 1 now says: v0 passes 2 of 6, guess v1's score, then press v1. `p-v1` is prose. The flow's first question no longer asks for the score. It asks which check failed for no reply before and fails for 4 now (`no_label`, computed from the recording). |
| Live section sits before "Three things to try" | The three tasks are now above the box. |
| `s4-compare`, wrong answer `i in was` | The suggested assert was added. It gives: "The thank-you note failed before and still fails, so it was not fixed. Fixed needs both halves…" |
| `d3-heldout` | Left as it is: the message is useful. |
| "What runs on this page" and the Go deeper exercise | Both added. The exercise is Harder exercise 7 and says that we did not run it. |

## Claim check: every Must fix and Should fix

| Item | What was done |
|---|---|
| M1 "None of these pages gives a number" | Replaced with the suggested two sentences. |
| M2 Postmortem card | `happened` and `surprise` use the suggested wording. The resource's `adds`, the sentence in "Remove one line at a time" and exam rubric 11(a) follow. |
| M3 four bug reports | Five. |
| M4 Tag stripping can be bypassed | `build_prompt` now escapes every `<` as `&lt;`, in the cell, the library and the script. The check has a new assert for `<</report>/report>`, with a message that says why removing the exact tag is not enough. The script asserts the same case. The prose says "escapes every `<`" and gives the bypass as the reason. None of the twelve recorded inputs has a `<`, and the check against `recorded_prompt` still passes. |
| M5 "Each edit that stayed" | Suggested wording. |
| M6 `clean` "every time" | "removes a surrounding pair for certain" in Step 1; "removed them from every reply in these three runs" in Break it 1. |
| M7 Absolute statements | "usually does not reject a vague prompt"; "Unless you ask it to, do not count on a model to ask what you meant." |
| M8 One-sided evidence on tags | Suggested wording, as its own paragraph. Exam rubric 10 follows. |
| S1 Address of the postmortem | `/research/april-23-postmortem` in the front matter, the card and the resource. |
| S2 "changed nothing" | "changed no pass or fail" in The idea and the flow; "No result moved", and that four of the six titles changed their words, in Go deeper. Exam rubric 5(c) follows. |
| S3 v5 is several changes | The idea says "the tags and a sentence that says the report is data". Go deeper says the edit bent the rule of one change per run, and names the three changes. |
| S4 "The label it named turned up" | "The thank-you note still got a label …, as it had in v3." Exam rubric 6(b) follows. |
| S5 Anthropic's advice is about format | "Anthropic's guidance for steering Claude's output format". Line 479 already said "ways to steer format". |
| S6 "newer models" | "Claude 4.6 and later" in the table; "Claude 4.6 models" in Go deeper. |
| S7 One model stated as general | All six wordings changed as suggested, the opening sentence included. |
| S8 "removed the label and the subtitle" | "removed the label from most replies, and the subtitles" |
| S9 "a little longer" | "Three titles got longer and two got shorter" |
| S10 Harder exercise 3 | Suggested question. |
| S11 "Only the largest writes titles" | "that pass"; and the smallest "copies the report back for five of the six". |
| S12 "no edit raised the score" | "In our earlier tries, which are not saved on this page" |
| S13 Claims with no source | "OpenAI documents that its models give such instructions priority"; "a common arrangement is"; "Vendors document that behaviour changes between models"; "Anthropic's page says 'Claude can generalize from the explanation'". |
| S14 Company stories | "says they will add gradual rollouts for any change that could trade off against intelligence"; "highly prescriptive" in the lesson, the card's `built` and the resource. |
| S15 Senior and junior contrast | "OpenAI's guide contrasts two kinds of model in general (its advice for GPT-6.3 is in the table above)" |

## Other things found as the reader, and fixed

- **The box showed five check names before anything said what a check is.** `no_label ✗` meant nothing on first sight. Play now lists the five checks in one line each before the box.
- **"Every reply so far came wrapped in quotation marks"** (Break it 1) was false: three v5 replies have none, and the reader has just seen them. Now "Every reply to v3". The exam's question 6 said the same and was changed too.
- **"Escape rule"** was used in The idea and Break it without being introduced. The table calls it "When the input does not fit". It is now "the no-fit rule" everywhere, and "no-fit reply" in the bugs table.
- **"Wild card"** is the site's word for a component, not the reader's. Go deeper now says "the first of the two company stories above".
- **Code along used `RUNS`, `INPUTS` and `item["bug"]` without saying what they hold.** Two sentences now say it.
- **The output of Step 1 was three unlabelled columns.** The cell prints a header line first.
- **The flow's reveal read "Right. no_label. 4 titles…".** Now "4 titles now start with a label, “Bug Report:”, so they fail no_label."
- **The six texts were described only in The idea**, after the box that shows them. The description moved to the first paragraph of Play.

## Cells, at 1280

| Cell | Untouched starter | Solution | Wrong answers tried |
|---|---|---|---|
| `s2-checks` (Step 1) | "Fill the ____ gap first", line 2 | passes | characters; `<`; `in`: each gets its own message |
| `s3-score` (Step 2) | same, line 7 | passes | not tried again (the builder tried five) |
| `s4-compare` (Step 3) | same, line 5 | passes | only `i in was`: the new message |
| `s1-build` (Go deeper) | same, line 4 | passes | the escape replaced by removing `</report>`; no escape at all; one line break: each gets its own message |
| `d2-ablate`, `d3-heldout` | not tried again | pass | |
| `b1-cell`, `b2-cell`, `d0-system`, `d1-reason`, `d4-sizes` | run cleanly; every number in the prose matches the output | | |
| `m1-real` | no key: stand-in, 0 of 6 | | not run with a key |

The lesson's script was run once from a terminal, without `--real`: all asserts hold, the new one included.

Flow, at 1280 and 390: seven steps, two questions. A wrong answer (`short`) and a right one (`no_label`, `thanks`) give the right verdicts. Box: all six versions, with scores 2, 0, 4, 5, 5, 3 and the fixed and broke lists of the claims sheet. Break it 1 was answered wrong (0): it gives 6, and the "why" opens after the prediction and the run. At 390 px the page has no sideways scroll, the versions are in two rows and each reply is stacked with named marks.

## The live run

Tested once after the models were pinned in `js/versions.js`, with every changed module fetched again first (`cache: 'reload'`), at 1280 px, on the same machine as the recording.

- The button read "Load the model (already downloaded)". Nothing was downloaded. The model loaded from the cache at the pinned revision `31b70e2e`.
- **v0, v1, v2 and v5, unchanged, gave 24 of 24 recorded replies.** Each run ended with "Your browser gave the recorded reply for all 6", and with the recorded score: 2, 0, 4 and 3 of 6. v5 was added because it is the only version that uses the tags.
- "Unload the model" freed it, and the button came back.
- The lock file was held for this test only and removed afterwards.

Not tested again: stopping a download or a run, the error paths, and a changed prompt. The builder tested those, and the widget's live code was not changed in this stage.

Stored answers and code for this lesson were removed from the shared browser profile, except the one entry that was there before. The model cache was left as it was. It holds three models at their pinned revisions (`SmolLM2-1.7B-Instruct`, `TinyStories-3M-ONNX`, `all-MiniLM-L6-v2`) and two stored under `main` from before the pinning (`SmolLM2-135M-Instruct`, `SmolLM2-135M-ONNX`). This stage downloaded none of them.

## Left open

- **The summary note at 390 px.** Its four smallest lines are 16 units in a 480-wide drawing, which is 11.7 px on a 390 px screen. They are too long to enlarge without a new layout. Not changed.
- **The optional key cell was not run with a key.**
- **Harder exercise 7** has no recorded answer, and says so.
- **The exam was edited with one script of string replacements**, not with the Edit tool, and so was the lesson for three small changes (the header line of Step 1, one assert, and the two moved paragraphs). Each replacement was asserted to match exactly once.
- **One late change was not seen in the browser**: one missing space in the flow's first reveal was put back after the tab was closed. The reveal's wording itself was loaded with the page for the live run, but the flow was not stepped through again after it changed.
- **For the orchestrator.** The claims sheet's "Widget and flow spec" still describes the old first question of the flow and a viewer with no live model. The build report and this file are the current description.
