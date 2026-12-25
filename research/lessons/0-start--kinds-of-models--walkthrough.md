# Beginner walk-through: `0-start/kinds-of-models`

25 December 2026. Done in the built-in preview browser at 1280 and 390 px, as a reader who skipped every earlier lesson. Progress and saved code for this lesson were cleared first, so every part started fresh.

## For the orchestrator

- **Shared content was changed through `tools/add.py`** (glossary `reasoning-tokens`; wild `phonepe-open-and-frontier`, `mercari-small-open-model`; resources `smollm2-135m-instruct-card`, `gemini-thinking-docs`). These edits were picked up by a commit made by another stage while this one ran, so they are already in history.
- **Not fixed, shared:** a table inside `<right-now>` gets the narrow column (582 px at 1280), not the wide one. The four-column vendor table is 1,590 px tall there and breaks model ids in the middle (`gpt-6.2-` / `sol`, `thinking_leve` / `l`). It is readable, and it scrolls inside its own box at 390 px. A CSS rule for tables in `<right-now>` would fix every lesson.
- **Not fixed, shared:** a wild card prints "Checked " before `as_of`, which gives "Checked reported in July 2026".
- **Not fixed, shared:** a number question in a flow accepts any text as an answer ("abc" is marked "Not quite" instead of being refused).
- The four glossary corrections at the top of the check file (`closed-model` short and example, `base-model` short and loose) were already in `content/glossary.json` when this stage started.
- `model-size-and-memory` and `reading-a-benchmark-claim` belong to `follow-an-ai-conversation` and were not touched. `reasoning-tokens` (catch-up) has its home here and already said "With a closed model".

## Check file: what was applied

Every "Must fix" (1 to 8) and "Should fix" (1 to 20) was applied with the check file's wording or evidence. No fact was added from outside the claims sheet and the check file.

| Item | Change |
|---|---|
| Must 1 | OSI sentence replaced: the OSI does not review individual models, and we have not checked each one. OSI FAQ added to the sources |
| Must 2 | Llama 4 row: the EU restriction for multimodal models, quoted, with the end-user exemption; "had more than 700 million monthly users when Llama 4 came out". Use policy linked |
| Must 3 | Mistral row: a company or affiliate that runs a Model as a Service business needs a licence before any commercial use; internal use and Mistral's own products exempt. Kimi row: "before any commercial use" |
| Must 4 | Muse Spark Open row: the company's total revenue over 20 million US dollars in 12 months |
| Must 5 | Under the recording: the card's "DO NOT use greedy decoding" quotation, its advised settings, why we used greedy, "Do not copy that setting", and the card link. "Greedy decoding" is named where the recording is introduced |
| Must 6 | Gemini: "Every Gemini 4 and 3.x model in the thinking page's table is 'On'" |
| Must 7 | GPT: the three models the guide names; `gpt-6.3-astra` "defaults to medium", Terra and Luna pages also say medium |
| Must 8 | PhonePe `surprise` rewritten as given |
| Should 1 | "how the Claude, GPT, Gemini and open-weight families below work, as far as their documentation shows" |
| Should 2 | 15.8 s and 3.2 s removed from The idea, from exam question 11 and from rubric 9 and 11. They remain only in the widget's flow, in a line that starts "This recording took", and in the script's recorded data |
| Should 3 | "on one device a prompt gives the same reply each time" (lesson and widget line) |
| Should 4, 5 | GPT "turn it off" cell: Terra and Luna accept `none`, Astra offers `low` to `max`. "older Flash models". Both models pages added to the box's sources and the front matter |
| Should 6, 17 | "hold no base model"; "Running one yourself is the sure way" |
| Should 7, 8, 9 | Apache row mentions the two usage policies (Muse Glimmer policy linked); MIT row: copyright freedoms, no patent clause; "We found no released training set" |
| Should 10 | "under terms that allow any use" in the open source definition |
| Should 11 | "Thinking from before your latest question"; "For every earlier assistant message", with one sentence on tool loops |
| Should 12 | "its reply shows it does not use them as the chat model does" (lesson and rubric 7) |
| Should 13 | "DeepSeek's R1 paper, for example, trains…", linked, added to sources |
| Should 14 | IFEval is now given as a score with no base score to compare; MMLU 31.5 is attributed to the card's `SmolLM2-135M-8k` |
| Should 15, 16 | "Anthropic says of Claude Fable 5.2"; "A closed API also wraps your messages (our reading)" |
| Should 18, 19 | Mercari `surprise`; both resource lines |
| Should 20 | `chat-template` catch-up: "can give". `open-weights` catch-up: "Few large models meet this" dropped; "Claude, Gemini and OpenAI's GPT-6 models" in the catch-up and the lesson |
| Glossary | `reasoning-tokens`: "With a closed model you see none of them, or only a summary" |

Exam rubric changes, only where a corrected fact was contradicted: 2 (40-token limit), 7, 9, 10 (Kimi, Muse Spark, Llama 4 EU clause), 11 (question no longer asks for times; rubric says the lesson gives none), 12.

## Builder's findings

- "30 tokens" is now "our limit of 40 tokens cut it off", and the quotation is called the start of what it wrote.
- Timings: see Should 2.
- `<break-it>` b1: confirmed, see below.

## What the walk-through found, and what changed

| Found | Fix |
|---|---|
| Core ran about 22 to 23 minutes: 2,090 words of prose | Cut to about 1,900 and removed two actions. Details under "Time" |
| The idea question `p-think` printed its answer (105) in the sentence before it | Now asks how many more tokens you pay for with thinking on: 372 |
| `s2-split`: a typo in the first gap gave a raw `ValueError: not enough values to unpack` before the check could speak | The line now uses `rpartition`, so a wrong marker reaches the check: "The answer still has a marker in it… Cut at the closing marker". Hint 1 explains `rpartition` |
| `s1-render`: `m.role` (a JavaScript habit) gives `AttributeError: 'dict' object has no attribute 'role'` | Hint 1 now says "write `m["role"]`, not `m.role`" |
| `b2-cell`: "set thinking to 3000 and run again" was easy to break (replacing `389, 88` with `3000` gave a raw `TypeError`), and cost a second run | One run now prints both cases through a small function: the recording at caps 800, 400, 300, and a hard problem (3,000 thinking, 500 answer) at 4,000 and 1,024. The "why" text matches |
| `↵` in the panels was never explained | "(`↵` marks a new line.)" in Play |
| "system prompt" used before it is explained, for a reader who skipped Messages | "(standing instructions for the model)" |
| Base model with the template also prints stray words (`nourishing`) that the "why" did not mention | "scraps such as `assistant` and stray words" |
| Recording label said "greedy, limit 40", jargon at that point in the page | "likeliest token at each step · limit 40 tokens" |
| Open and closed: a three-column table, then two paragraphs, with nothing to do | A three-item list; shorter. The margin note sits beside it at 1280 |

No instruction was found that names a side of the screen.

## `<break-it>` b1, with the changed shared component

- Before anything: "Predict, then run the model. The reason opens after that." The "why" is closed.
- 1280, prediction first (a wrong one): still closed, "Run the model to see why." **Show a recording** then opened it.
- 390, run first (live, WebGPU): still closed, "Write your prediction to see why." The prediction then opened it.
- Live runs matched the text: chat without template wrote one token, `<|im_end|>`; base with template wrote quiz questions with `assistant` between them and ran to the limit.

## Cells

Each was run with its own Run button. "Solution" means Show solution, Show it, Copy into editor, Run.

| Cell | Starter, 1280 | Solution, 1280 | Starter, 390 | Solution, 390 | Wrong answers tried (all caught with a message that names the mistake, unless noted) |
|---|---|---|---|---|---|
| `s1-render` | Fails: "Fill the ____ gap first", line 4 | Passes | Same | Passes | no new line after `assistant`; `<|im_end|>` after `assistant`; no start marker; role and content swapped; string literals; `m.role` (raw AttributeError, now decoded in hint 1) |
| `s2-split` | Fails, line 5 | Passes | Same | Passes | gaps swapped; `"</think>"` twice; `"<think>"` twice; typo in the marker; `"<|im_end|>"`; unquoted marker (SyntaxError, line named) |
| `s3-bill` | Fails, line 2 | Passes | Same | Passes | answer only; thinking only; input added to output |
| `b2-cell` (no check) | Runs; 477/88, 400/11, 300/0, 3500/500, 1024/0 | | Same | | |
| `d0-switch` | Fails, line 6 | Passes | Same | Passes | no new lines; turn closed with `<|im_end|>` |
| `d1-history` | Fails, line 8 | Passes | Same | Passes | role `"user"`; content left as it is |
| `d2-fewshot` | Fails, line 5 | Passes | Same | Passes | bare question; question without `A:` |

At 1280 the solutions were typed into the editor; at 390 they came from the Show solution button.

## Other things done in the browser

- Predict, both questions in The idea, and both Break it questions, each answered wrongly at least once.
- Play at 1280: Send before loading (the button is disabled), load, the France prompt and `hello` live. At 390: a custom prompt with Show a recording (the box says it switched to the first example).
- Flow: all ten steps at both widths, one question wrong and one right, with a live result and with a recording.
- Wild card with "what would you do", recall set, summary note, catch-up cards and the vendor tables were opened and read.
- **Sideways scroll at 390:** a script compared `scrollWidth` with `clientWidth` on the document and body, and looked for any element past the right edge that is not inside a scrolling box. Run after Predict, with a result in Play, at flow step 9, with every cell run and Go deeper open, and with both experiments open: 390 against 390 each time, no element outside. Same at 1280.

## Time for the core

About **19 to 20 minutes** for the reader who opens all three catch-up cards, and about 18 without them.

- Reading: about 1,900 words, 8 to 9 minutes. Cards: 1.5 minutes.
- Predict 0.5. Play 3.5 (load, one send, ten flow steps with two questions). Two questions in The idea 1. Three cells 3.5. Two experiments 2.

Cut from the core to get there: the `hello` step in Play (the button is still there), the second run in experiment 2, the build-step comparison (now in Go deeper, "Choosing how much to think"), a duplicated quotation, the pointer to Messages, and the table in Open and closed. The Qwen warning added about 55 words. On a first visit over a slow connection the 240 MB download adds to this; the recording path does not.

## Not tested

- Safari, Firefox, a real phone, a machine without WebGPU (the builder covered WASM).
- A first visit with an empty cache: both models were already downloaded here.
- The pens prompt live in Play, and a live custom prompt through all ten flow steps.
- `code/0-start/kinds-of-models.py` from a terminal, and `tools/check_lessons.py` (CI runs them). The script was not changed; it still uses its own split and is correct.
- No link was opened again. New links (OSI FAQ, Llama 4 use policy, Muse Glimmer usage policy, DeepSeek-R1 paper, the two models pages) are the ones the check stage opened.
- The learner exam.
