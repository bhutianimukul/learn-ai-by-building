# Beginner walk-through: `0-start/run-a-tiny-model`

Done 2026-12-25 in the built-in browser at 1280 and 390 px, tiny model on WASM. The reader played: a senior software engineer, new to machine learning, on their first two minutes on the site. The page's own buttons and fields were operated, mostly from a script.

## Result

- Core time, honest estimate: **about 20 minutes** (20 to 21). Before the changes it was about 22 to 23.
- Every cell behaves from a clean state at both widths. The flow works in Greedy and Sample modes. The three Break it experiments were done for real. Console clean. No sideways scroll at 390 px.
- All 3 Must fix and all 7 Should fix from the claim check are applied. All four builder points are applied.
- One thing was not measured: the first-visit download. The model was already in this browser's cache (load took 0.7 s). The estimate allows about 10 seconds for 23 MB.

## The first two minutes

| Question | Finding |
|---|---|
| Is the download size stated before anything downloads? | Yes: "It downloads about 23 MB once" in the text, and the button itself says "Load the model (about 23 MB)" on a first visit. Nothing downloads before the press. |
| Is it obvious what to press? | Yes. One accent button in the box, named in bold in the sentence above it. |
| Does the model load and answer quickly? | From cache 0.7 s. One prediction takes 12 to 24 ms. |
| Is "token" used before it is explained? | It was, in the line under the title ("next-token probabilities"). Fixed. It is now introduced once, in the Predict reveal, as "a small piece of text: often a whole word, sometimes part of a word or one punctuation mark", as a tappable term, with a link to the Tokenization lesson. |
| Do the three opening sentences earn their place? | Kept, shortened to one sentence plus "Guess first, even with no idea. A wrong guess costs nothing." Without it, being asked to guess before being taught anything feels unfair. |
| Does the reader write the loop? | Not before: step 3 had two gaps on prepared lines. Now the reader writes the four-line body of the loop (call, pick, append, stop). Step 4 asks for the two lines of the sampling walk, not one letter. |
| Is the honesty about the story model clear? | Yes, and now from the first paragraph of Play: "it knows stories and no facts". Experiment 2 uses it. |
| A real model running within two minutes? | Yes: Predict (about 1 minute), then Load. |

## Terms, each checked at first use

| Term | Before | Now |
|---|---|---|
| token | used in the subtitle before any explanation | explained in the Predict reveal, tappable, forward link |
| probability | used without a meaning | "a number from 0% to 100% that says how likely that token is to come next" |
| trained | used without a meaning in Play | explained in Play in one sentence |
| open | not explained | "open: anyone can download it" |
| distribution | the sentence before the question gave the answer away ("together they add up to 1") | the definition is split: the sum is what the reader predicts, and the reveal completes it |
| parameter | explained | kept |
| greedy | the flow asked "Which token will greedy pick?" before the prose explained the word | explained in the instruction above the box |
| sample | explained after the run | explained in the instruction for the run |
| seed | "With seed 7" was used two sections before the word was explained | explained where the Seed box first appears |
| neural network | used once, never explained | removed ("not a real model … nothing in it was learned") |
| context window | explained in step 5 | step 5 moved, so it is explained in three sentences at the end of Code along |
| reasoning | new in the Right now box | one sentence before it is used |
| weights | table heading, never explained | one sentence under the table |

## What was wrong, and what changed

### Lesson text

1. **Step 3 did not make the reader write the loop.** Rewritten: one gap for the whole body, four numbered comment lines saying what to write, three hints. New check messages for the likely mistakes, each tried: no stop rule ("carried on for 10 more"), break before the append ("END is missing from the text"), no append, `tokens += token` ("adds a string letter by letter"), a string passed to the model, the probabilities appended, `max(probs)`.
2. **Step 4's gap was one letter (`p`).** Now two gaps for the walk (`r -= p`, then `if r < 0: return token`) and one for the call. New check for `r <= 0` (the exam asks exactly this boundary). The "same seed, same story" check ran the seed twice and could pass by chance with the unseeded `random` module (it did once here). It now runs it eight times.
3. **Step 1 needed two runs** and answered a correct first action with "Not yet". The `most_likely` part is gone: one gap, one run.
4. **Step 2**: `p < best_p` gave "returned None" with no word about the direction of the comparison. The message now asks whether it is the right way round.
5. **Core too long.** Step 5 (give the model only the last tokens) moved to Go deeper as "When the loop forgets" (cell id `d0-memory`). The flat-probabilities remark from experiment 3 moved to Go deeper as "The nearest thing to 'not sure'". About 250 words of core prose were cut. Code along now has four steps.
6. **More than 150 words without something to do** between the "add up to" question and the flow (223 words). The pure-function paragraph now sits before the question. The longest stretch there is now about 150.
7. **Break it, experiment 1** (builder point 1): `mp-b1` starts at `temperature="0" seed="7"`. At temperature 1 the reader now gets the two-friends story, which is clearly different. The reader is told to predict before the second press.
8. **Break it, all three** (builder point 2): the boxes start at temperature 0, so "drag Temperature to 0" is gone.
9. **Break it prose did not match the screen.** At temperature 0 the bars show what the loop will pick: 100% for the top token, 0% for the rest. The text said "look at the bars: ` a` about 19%". It now says that these boxes show 100% and why, gives the model's own numbers as such, and sends the reader to the Play box to see them (checked there: 19.2%, 9.1%, 43.1%, 14.3%).
10. **Experiment 3's question was answered on screen** ("Most likely next: ing") before the reader could predict. The question is now about what the 20 new tokens will be.
11. **The flow** (builder points 3 and 4): "From step 2 on, click the model box". The first run stops twice. A Sample run after a Greedy run on the same text stops once, because the "how many tokens go in" question is already answered. That is fine, and the text now says "The player asks one new question."
12. **Small**: "Show top 50" leaves a 50-row list open, so the text now says how to fold it. "Suppose you delete … Answer first, then do it" in the memory question.

### In real models (claim check)

| Item | Applied as |
|---|---|
| M1 | `top_logprobs` works only with reasoning turned off, on models that allow it (GPT-6 Luna, GPT-6.1 Terra): Documented, with the guide's sentence quoted. GPT-6.3 Astra does not offer it: Inferred, with the two sentences it rests on. |
| M2 | The Gemini reference still lists the option: Documented. Google staff reply of 5 August 2026 for 3.x: Documented. Gemini 4: Not public. |
| M3 | "Where an API shows the probabilities at all, it shows at most the top 20 … usually only on older models or with reasoning turned off." The "What lasts" bullet says "on some models". |
| S1 | Anthropic's OpenAI-compatible endpoint: `logprobs`, `top_logprobs` "Ignored", response field "Always empty": Documented. "So you cannot read them for Claude" stays Inferred. `seed` "Ignored" added under Seeds. |
| S2 | Anthropic's 400-error sentence and OpenAI's "omit" rule added to the sampling dials. |
| S3 | Column renamed "Context window". GPT-6.3 Astra: 1,050,000 tokens, at most 922,000 of them input. |
| S4 | "Among its values are…"; Go deeper says "Three stop rules you will meet first" and lists the other five values. |
| S5 | "builds a model API into the browser … downloads the model the first time a page asks". The card's "built" text changed the same way, through `tools/add.py`. |
| S6 | `run.c` passes only the newest token because it keeps what it worked out for the earlier ones. |
| S7 | "$8 and $40 for prompts under 272,000 input tokens, and $16 and $60 above that." |
| Redirects | Both links updated in the front matter and the Sources line. Five sources added to the front matter. |
| No source | "tends to be dull and to loop" softened to "can fall into a cycle". The "last digits" sentence now points to the site's own measurement in Go deeper. |

Every new quotation was searched for on its page today and found, word for word. The titles of the five new sources were read from the pages.

### Widget, stand-in, note, exam

- `widgets/run-a-tiny-model.js`: the code beside the flow is now Python in the names the reader uses in Code along (`pick_greedy`, `tokens.append`), 8 short lines that fit the panel without scrolling. It was JavaScript with comments cut off at 38 characters. Reveals now read "Greedy picks ','…" and "r lands on ','…". The end-token stop highlights lines 6 and 7.
- `code/_lib/toy_story_model.py` and the full script: the table printout was ragged, now in columns. "Not a neural network" in two comments became "not a real model". The script still passes its own assertions.
- `content/notes/0-start/run-a-tiny-model.html`: "… 50,255 more" ran into "they add up to 1." at 390 px. Two lines moved down.
- `exams/0-start/run-a-tiny-model.md`: rubric 10 rewritten for M1 to M3 (a bar is possible on OpenAI only on some models and settings). Rubric 1 uses the new token sentence. Rubric 6 says the last-token example is in Go deeper.

### Shared code

`normalise()` in `js/components/predict-q.js`: an answer with no letter or digit in it is now kept as written (after trimming, and with curly quotes and the minus sign straightened). Other answers go through the same steps as before. Checked in the page: `,` against `.` false, `.` against `!` false, ` , ` against `,` true, `  Paris. ` gives `paris`, `Two.` is accepted for `2|two`, `1,024 tokens` for 1024. In the live tokenization lesson all seven predict questions grade as before (the right answer on each, a wrong answer on four of them, stored state put back). In this lesson's flow the `,` choice is graded right and `␣there` wrong.

## Cells, from a clean state

| Cell | 1280 | 390 |
|---|---|---|
| `s0-table` (plain) | runs: 31 tokens, 52 rows | runs |
| `s1-call` | starter fails (gap, line 2); solution passes | same |
| `s2-greedy` | starter fails (line 4); solution passes | same |
| `s3-loop` | starter fails (line 9); solution passes; Step through opens | same |
| `s4-sample` | starter fails (line 6); solution passes | same |
| `d0-memory` | starter fails (line 4); solution passes | same |
| `d1-probability` | starter fails; solution passes, 0.0197568 | same |
| `d2-all-stories` | starter fails; solution passes, 198 stories, 0.04704 | same |
| `d3-stream` | starter fails; solution passes | same |

Seventeen wrong answers were run at 1280 px on the final cells. Each failed with a message that names the mistake, except `pick_sample(probs)` without `rng`, which shows Python's own error. `probs = next_probs` without the call also shows Python's own error (tried before the edits; that line did not change).

## Numbers re-read from the page

| Prose | Page |
|---|---|
| ` girl` about 67%, ` boy` about 22%; top ten about 96%; 50,257; none zero | 66.9, 21.7; 95.7; 50,257; smallest 6.9e-17 |
| Flow, greedy | `,` 80.2 → ` there` 96.6 → ` was` 97.6 → …; text "Once upon a time, there was a little girl" |
| Flow, seed 7 | third pick ` were` 1.8%, r = 0.977; text "Once upon a time, there were two friends," |
| Tom's pet: about 71%, then about 9% with ` mom` about 10% | 71, then 9.0 and 9.9 |
| Experiment 1, temperature 0 | same text twice: "…a little girl named Lily. She loved to play outside in the sunshine. One day" |
| Experiment 1, temperature 1, seed 7 | "…there were two friends, Tom and Sue. They loved to play together. One day, Tom", twice |
| Experiment 2 | "…a place where people go and have fun. It has many countries and people who are very nice."; ` a` 19.2, ` the` 9.1, ` Paris` 195th at 0.036% |
| "What is the capital of France?" | `"I don't know," Ben said. "Maybe it is a place where people live` |
| Experiment 3 | 16 characters, 23 tokens, `ing` 43.1; "…हैing." then "The little girl was a very happy and she smiled." |
| `def add(a, b): return` | ` to` 14.3; "to the other animals." |
| Stand-in | 31 tokens, 52 rows, 0.8 and 0.2, seed 1 story, 20 calls |

## Time, as that reader

| Part | Minutes |
|---|---|
| Intro and Predict | 1.2 |
| Play, with a first download of about 10 s | 2.6 |
| One call, and the "add up to" question | 1.1 |
| The flow, Greedy (20 steps, 2 questions) | 2.2 |
| The flow, Sample (to step 9, 1 question) | 1.2 |
| No memory | 1.1 |
| Code along: intro and table 0.7, step 1 0.7, step 2 0.8, step 3 2.3, step 4 2.6, close 0.4 | 7.5 |
| Break it: three experiments | 3.8 |
| **Total** | **about 20.7** |

About 2,240 words of core text, questions and reveals included.

## Left as it is, for the orchestrator

- **`<model-play>`**: hovering a bar shows "raw score (logit)". The lesson explains the word only in Go deeper.
- **Experiment 1**: the reason opens after one generate and the prediction, so before the second press. The reader still checks it by pressing.
- **First-visit download** was not timed (cached here).
- The map now lists every lesson of module 0 as "not written yet". That comes from `content/curriculum.json`, which this stage did not touch. `tools/index.py` was not run.
- The exam must be taken again by a fresh learner: step 3, step 4, the Right now box and rubric 10 changed.
