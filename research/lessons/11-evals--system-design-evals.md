# Claims sheet: 11-evals/system-design-evals

Written 2026-12-26. All pages opened that day.

## Where the numbers come from

Quillmere is invented. Traffic, rates and limits are guesses of ours in `code/_lib/eval_desk.py`. `code/11-evals/system-design-evals.py` asserts the computed numbers. No model runs, and the page says so. The port in the widget was compared with the Python on all 1,512 designs of the grid: no difference.

The number of answers uses the usual two-sample formula for proportions with 1.96 and 0.84 (5% false alarms, 80% power). The pair formula for the full set uses the share of changed grades (guess: 8 in 100) and leaves out the small squared-difference term.

## Claims

| Claim | Quote or value | Source |
|---|---|---|
| Layers | "no single evaluation layer catches every issue" | anthropic.com/engineering/demystifying-evals-for-ai-agents, 2026-01-09 |
| Ownership | "establishing dedicated evals teams to own the core infrastructure, while domain experts and product teams contribute most eval tasks and run the evaluations themselves" | same |
| CI sets | "Test datasets for CI are small (in many cases 100+ examples) and purpose-built." | hamel.dev/blog/posts/evals-faq, modified 2026-11-28 |
| Live traffic | "you can sample live traces and run evaluators against them asynchronously. Since you usually lack reference outputs on production data" | same |
| Dropbox, all of the card | "about 150 canonical queries", "under 10 minutes", "One of the biggest surprises was how many regressions came not from swapping models but from editing prompts", "need versioning, testing, and recalibration", "exact retriever version, prompt hash, and model choice" | dropbox.tech, practical-blueprint-evaluating-conversational-ai-at-scale-dash, 2025-10-02 |
| Prices | Claude Sonnet 5.6 $2 / $10, Claude Haiku 5.5 $0.10 / $0.50 for prompts up to 100,000 tokens | platform.claude.com pricing |

## Could not confirm

- Dropbox says both that the full suite runs once a pull request "was merged" and that "the merge was blocked" on a miss. The card says only "after a merge" and leaves the blocking out.
- That a gate without trust gets switched off, and the rollout by weeks, are judgements of ours without a source.
- No vendor changed a judge in the way of Experiment 1. The rates are invented.

## Browser list

- `<pipeline-desk>` at 390 px: seven rows, the limit under the value; three sliders by keyboard.
- The flow in the three "full set" modes, with 0 live answers, wide and narrow. Two-line labels in the boxes, and the small text beside or under them.
- `<design-canvas id="quillmere">` with its `<scoring-guide>` far below.
- The wild card with `ask`.
