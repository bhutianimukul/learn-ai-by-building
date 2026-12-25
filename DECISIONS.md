# Decisions

One line each: what was chosen, and why. Newest at the bottom.

## 2026-12-25

- **Single page with a hash router** (`#/l/<lesson-id>`). GitHub Pages has no rewrites; hash routes deep-link without a build step or a 404 trick.
- **Lessons are Markdown fetched and rendered in the browser** with a pinned Markdown library. A new lesson is one `.md`, one `.py` and at most one widget file.
- **Shared data lives in JSON files** (`content/*.json`) that lessons reference by id, so the In the wild, Resources, Glossary, Notes and Coverage pages need no aggregation build.
- **`tools/index.py` copies lesson front matter into `content/curriculum.json`.** It is a stdlib script, not a site build: the site still deploys as plain files. It exists because "Where this is used" needs a reverse index.
- **Lesson page direction.** Sketched three: (A) one reading column with widgets breaking out wider and a sticky part rail; (B) split screen with prose left and a persistent code pane right; (C) one activity per screen, like cards. Chose **A**: it is the only one that stays readable on a phone, keeps code next to the sentence that explains it, and lets Go deeper run long. Took the part rail from C so the reader always sees the nine parts and what is done.
- **One accent colour: warm gold `#e6c36a`** on near-black. It marks only the thing to act on. Hand notes use a cream ink so they read as a second voice without adding a second accent.
- **Stop button terminates the Pyodide worker.** GitHub Pages cannot send the cross-origin isolation headers that Pyodide's interrupt buffer needs, so killing and recreating the worker is the only stop that always works.
- **Checks run in GitHub Actions, not locally.** `tools/check_lessons.py` proves each solution passes its check and each unfilled starter fails it, and runs every full script.
- **Catch-up cards are keyed by concept id, not lesson id**, and each points at one exact section of one lesson. A lesson's `needs` lists catch-up ids, which gives "Before you start", "Where this is used" and the skipped list from one field.
- **Model tiers for the build agents:** research and the hardest writing on the strongest model, code on the next, verification and mechanical checks on smaller ones.
- **Default local model: TinyStories-3M (about 17 MB).** Small enough to download on a phone connection; SmolLM2-135M (about 118 MB) is offered as an opt-in when a lesson needs a more capable model. Sizes are shown before any download.
- **Code editor is a textarea over a highlighted layer, not CodeMirror.** CodeMirror 6 from a CDN needs an import map with 18 exact pins; the textarea needs nothing and works on phones.
- **What we do differently from the reference site,** after reading it: its diagrams are static Mermaid charts with a dot moving along edges, and nothing responds to input. Ours are drawn from the reader's own values, one change per step. Its lessons run 30 to 55 minutes of reading; ours keep the core to 15 to 20 minutes with something to do every 150 words.
- **Every lesson is examined on a learner that knows nothing else** (owner's request). A small-model agent reads only the lesson, then answers situation questions: trace a request, debug a symptom, judge a claim, apply the algorithm to new numbers. It must name the section behind each statement or say "not taught". A miss is a defect in the lesson. Chosen because a writer who knows the subject cannot see the gaps in their own explanation.
- **The repository is `learn-ai-by-building`** under the personal account, served by GitHub Pages from the root of `main`.
- **Three course topics the coverage check first marked "left out" got lessons instead** (probing, comparing representations, fine-tuning an encoder), because the rule is to never drop a topic. Retired APIs and removed protocol features are taught as "the old way" inside the lesson on what replaced them, not left out.

## Recording model replies on a GitHub runner (2026-12-25)

Models over 200 MB are recorded by `.github/workflows/record.yml` with `tools/record.mjs`, not on a laptop. The prompts are committed as `recordings/<job>.json`; the replies come back as an artifact and go into the lesson's file in `code/_lib/`. The model file, its commit and the Transformers.js version are the ones the site uses.

Checked with `browser-against-runner`: SmolLM2-1.7B-Instruct, greedy, 80 prompts. The runner (CPU) and a desktop browser (WebGPU) gave the same label on 77 of 80 (0 examples: 15 of 40 right on both; 2 examples: 25 against 27 right). The raw scores of the four labels at the first step differed by at most 0.38 (compared on 40 prompts). So "greedy" repeats on one machine and not exactly across machines. Rule: all numbers a lesson compares come from one machine, and the lesson names it. A result that hangs on two or three replies is not a finding.
