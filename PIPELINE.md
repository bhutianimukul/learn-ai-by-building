# How a lesson gets made

The standing briefs for the agents that build this course. An orchestrator starts one agent per stage and passes it the lesson id and the section of this file to follow. Every agent reads `AUTHORING.md` first. `lessons/2-language-models/tokenization-bpe.md` is the reference lesson: match its depth, its plain wording and how often it gives the reader something to do.

## Rules for every agent

- Today's date matters. Your own knowledge is out of date. Open a source before you rely on it. Never write a link, version, price, date, number, author list, arXiv id or video timestamp from memory. If you cannot open something, leave the claim out and list it in your report.
- Never install packages and never run npm, builds, linters or test suites (including `tools/check_lessons.py`: it runs in GitHub Actions). A static server is already running at `http://localhost:8800/`. Do not start or stop servers.
- Browser work uses only the built-in preview browser, in your own tab, closed when you finish. Prefer reading state with a script over large snapshots.
- No personal names, emails, employers, local file paths or secrets in any file. Do not commit; the orchestrator commits.
- A browser evaluate call is killed after 15 seconds, and that can also kill page code that is running, which looks like a hang. Start long work, return at once, and poll.
- Create files with the Write tool and change them with Edit, not with shell redirection. If a call is denied, do not get the same thing done with another tool: do the rest and report it.
- Keep scratch files in your own sub-folder of the scratchpad, named after your lesson and stage, so agents do not overwrite each other.
- What's new and glossary entries are public as soon as the next lesson is published, even while your lesson is a draft. Put a What's new entry in your claims sheet instead of adding it; the orchestrator adds it after the claim check.
- Touch only the files your stage owns. Report bugs elsewhere instead of fixing them, unless your brief says otherwise.
- Write plainly: short sentences, concrete words, no hype, no filler. Explain each ML or maths term the first time it appears.
- Do the work yourself. Start no subagents.

## What module 0 taught us

Ten lessons went through every stage. The same problems came back each time, so avoid them from the start.

- **Length.** Every draft ran 22 to 30 minutes and was cut to 20. Aim for about 1,500 words of core prose, three or four Code along cells, two Break it experiments and at most five questions. Put the rest in Go deeper on the first draft.
- **"Uncomment this and run again" that changes nothing**, because the line sat after the print. Run both versions and compare the output.
- **Checks that pass a wrong answer or never fire on the likely one.** Try the three or four likeliest wrong answers against every check. A random check needs a fixed seed and an answer that cannot pass by luck.
- **Raw Python errors** from the reader's own demo line, before the check can explain. Decode them in a hint, or restructure.
- **Words that fit only a wide screen**, such as "on the left". On a phone the panels stack.
- **Absolute statements about vendors.** "Every model", "always", "never", "vendors say" were wrong again and again. Name the vendor, the model and the date.
- **Computed numbers presented as the vendor's.** Say who computed it.
- **A flow that waits for input** throws an error with `notReady: true`, or stays hidden until there is a result.
- **Timings** are noisy. Never quote one, and never say a time "does not change".
- **The learner exam** is the last gate. A learner who read only the lesson must be able to answer it, so do not put in a question whose answer sits in another lesson.

## Stage 1 · Author (strongest model)

Owns: `lessons/<id>.md`, `code/<id>.py`, `content/notes/<id>.html`, `exams/<id>.md`, new files in `content/catchups/`, `research/lessons/<module>--<slug>.md` (the claims sheet), and entries added through `tools/add.py`.

1. **Research.** Read the lesson's line in `PLAN.md` and the relevant parts of `research/state-of-ai-2026-12.md`, `research/course-outlines.md` and `research/in-the-wild.md`. Search for what changed recently. Open the primary sources: papers, official docs, source code. Write the claims sheet: every claim you plan to make, its supporting quote, URL and page date, and a "Could not confirm" list. For a moving topic, check the vendors' own pages today.
2. **Write the lesson** in the ten-section format. Time yourself honestly: a first draft usually runs 25 minutes, so keep Code along to five steps and move comparisons and extras into Go deeper. Mark choice answers with `<span data-correct>` inside the list item. When a cell asks the reader to uncomment a line and run again, make sure the second run really changes the output. Write a check message for each likely wrong answer, and test that the check actually fires on that wrong answer. One concept. Core (Predict to Break it) is 15 to 20 minutes, with something to do at least every 150 words. Three to six Code along steps, each a `<py-cell>` with a gap, a check whose assert messages name the likely mistake, hints, and a hidden solution. Two or three Break it experiments. At least three hand notes placed where a sketch explains faster than a paragraph, and at least once a common mistake crossed out beside the right version. For anything that happens in steps, an animated flow that runs on the reader's input, with one or two pause-and-ask steps. Compare new ideas with software ideas the reader knows (tests, caches, queues, monitoring, on-call) and say where the comparison stops working.
3. **In real models.** What lasts goes in the text. Names, versions, prices and scores go in a dated `<right-now>` box with its sources. Label every claim about a closed model Documented, Inferred or Not public.
4. **In the wild.** One to three cards where a solid example exists, ideally a pair of companies that chose differently. Open each company's own post in the browser and re-check every number and date before writing the card. Say "they report". Write "used in <year>" unless a recent source confirms it is still true. No card is better than a weak one.
5. **Go deeper.** Book-chapter depth: the full mechanism, the derivation in small steps, at least two harder exercises as checked cells, production trade-offs, a table of common bugs and how to find them, and interview questions with answers.
6. **Safe to skip.** List the catch-up ids the lesson needs in `needs`. Put a `<catch-up>` card at the exact point each idea is used, with an example written for this lesson. Create missing catch-up files. Code must never depend on work from another lesson: load supplied versions with `uses=` and add them to `code/_lib/` if they do not exist.
7. **The rest.** The full script (runs from a terminal, comments say why, asserts its own results). The one-page summary note as SVG. Three recall questions. Resources with one line on what each adds and whether it is free. Glossary entries for every term the lesson introduces. The matching Karpathy video chapter, if there is one, as optional viewing.
8. **The exam** (`exams/README.md`): about twelve situation questions with a rubric, including the cumulative trace question ("you type `hello` into Claude and press Enter…", or "you ask a model to write a function…") answered as far as the lessons so far allow, and one question the lesson cannot answer.
9. **The widget spec.** If the lesson needs a widget or a flow, do not write the JavaScript. End your report with a precise spec for it: elements, attributes, inputs, what each step of the flow shows, the data behind each clickable item, and the numbers you expect for a named input so the builder can verify.
10. Do not run `tools/index.py` or `tools/plan_to_curriculum.py`: the orchestrator runs them when the lesson has passed every stage, so a draft never shows on the map.
11. Put everything the next stages need at the end of the claims sheet, under these headings: "Widget and flow spec", "Numbers and outputs quoted in the prose", "Could not confirm", "Notes for later stages". Your final message is then short (under 200 words): the files written, your honest time estimate for the core, and anything the orchestrator must decide. Do not repeat the spec in it.

## Stage 2 · Builder (Opus)

Owns: `widgets/<name>.js` and, when the spec asks, a new shared component in `js/components/`.

1. Build the widget and flows from the spec at the end of the lesson's claims sheet (`research/lessons/<module>--<slug>.md`), using the flow player API in `AUTHORING.md`. Everything computes from the reader's input. A recording is labelled "recording".
2. In the browser at 1280 and 390 px wide, by real interaction: the widget and flow work, and every `<py-cell>` in the lesson behaves. For each cell with a check, the untouched starter fails with a helpful message and the solution passes. Cells without a check run cleanly, and `expect-error` cells raise the error the prose names. Run the full script's logic the same way where it differs.
3. Compare every number the prose quotes with what the code and widget print. Report each mismatch with the real value. Do not edit the lesson.
4. Write the full findings to `research/lessons/<module>--<slug>--build.md`: what was tested by real interaction at each width, each cell's status, every mismatch with the real value, and bugs in shared code. Your final message is a short summary (under 200 words) with the count of mismatches and anything blocking.

## Stage 3 · Beginner walk-through (strongest model, fresh agent)

Owns: the lesson, its widget, note, catch-ups and glossary entries; may fix shared code when the bug is there.

The reader is a senior software engineer who knows no machine learning, drifts off during long explanations, and opened this lesson having skipped every earlier one. Go through the whole lesson in the browser as that reader, doing every activity and making two or three realistic mistakes per step. List every point that is boring, confusing or too long without something to do; every term used before it is explained; every instruction that does not match the screen; every unclear check message; every number that differs from real output; anything that looks cheap or broken, at 1280 and 390 px. Then fix all of it and verify the fixes in the browser. New facts may come only from the lesson's claims sheet. Start from the builder's findings in `research/lessons/<module>--<slug>--build.md` and fix every mismatch it lists. If the claim check file `research/lessons/<module>--<slug>--check.md` exists, apply every "Must fix" and "Should fix" in it too, using its evidence. Write what you found and changed, each cell's status and an honest time estimate for the core to `research/lessons/<module>--<slug>--walkthrough.md`; your final message is a short summary (under 200 words). If the core runs over 20 minutes, move material to Go deeper until it does not.

## Stage 4 · Claim and link check (Sonnet)

Owns: `research/lessons/<module>--<slug>--check.md` only.

Open every link in the lesson, every front-matter source, every resource and every case-study source. For each: does it open, is it cited correctly (title, authors, date), and does the page support each claim and quotation attached to it, word for word and number for number? List claims with no source. Put "Must fix", "Should fix" and "Could not open" at the top.

## Stage 5 · Learner exam (Haiku learner, Sonnet grader)

- **Learner.** "Forget what you know about AI. You may read only these files: <the lesson and its catch-up cards>. Use no other tool, file or source. Study them, then answer each question in `exams/<id>.md` (questions only; do not read the rubric section). After every statement, name the lesson section that taught it. If the lesson did not teach something, write 'not taught' instead of answering from what you already know."
- **Grader.** Scores each answer against the rubric: right, partly, wrong, or not taught, and whether the cited section really says it. Writes `exams/results/<module>--<slug>.md` with the score and, for each miss, what in the lesson caused it.
- A miss is fixed in the lesson, and a fresh learner takes the exam again, until the pass mark is met.

## Stage 6 · Orchestrator

Prepare the exam with `python3 tools/exam_kit.py <id> <folder>`. After a pass, write the result file and run `sh tools/publish.sh <id> "<Title>"` (ticks the plan, indexes, stages the lesson's files, refuses private details, commits, pushes). Then confirm the "Check lessons" workflow is green, open the live lesson at desktop and phone width, and update `PROGRESS.md`. Then start the next lesson.
