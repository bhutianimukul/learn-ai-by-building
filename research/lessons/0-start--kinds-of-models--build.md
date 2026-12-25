# Build report: `0-start/kinds-of-models`

25 December 2026. Tested in the built-in preview browser (Chrome 152 engine, Apple GPU, 8 cores).

## For the next stage: fix these

1. **Lesson, Predict reveal: "we cut it off at 30 tokens".** The box in Play stops at 40, so the reader sees more than the quotation: after `What is the capital of the` it goes on ` United States?`, blank line, `The capital of the United`. The quoted text is a true prefix of it. Say "we cut it off", or quote the 40-token text.
2. **Shared bug, not fixed: `js/components/break-it.js`.** Experiment 1 (`b1`) has no `<py-cell>` or `<model-play>` inside, so `<break-it>` counts it as already run. Its "why" opens right after the prediction, before the reader runs anything. The waiting line also says "run the cell". `<kinds-play mode="swap">` already fires `model-play:generated`, for a live run and for a recording. Three small changes are needed:
   - in the `ran:` line, use `!this.querySelector('py-cell, model-play, kinds-play')`;
   - in `played`, accept `model-play:generated` when `mode` is `generate` **or** `swap`;
   - in `update()`, say "run the model" when there is a `kinds-play`.
3. **Lesson, The idea: "15.8 seconds" and "3.2".** They match the recording, but `PIPELINE.md` says never to quote a timing. The flow also shows the recorded seconds, as the spec asks. Orchestrator's choice.

## The WASM hang

**The hang was not reproduced as the author described it.** The q8 files load and answer on WASM in every order tried. Two causes that would look the same were found.

- **Reproduced every time: one failure breaks every later model.** Transformers.js 4.3.2 chains all session starts on one promise, and all runs on another (`IS = IS.then(create)`, `CS = CS.then(run)`). After one failed start, every later start on the page fails with the old error. With a graphics card that refuses to start, the old site code failed on `small`, then on "Try again", then on `tiny` and `embed`, which use only WASM. So the fallback from WebGPU to WASM could never work. By the same design, a run that never ends would block all later runs.
- **Seen once: a deadlock.** A WASM model was created while another ran in a loop with no pause, on a page that had used WebGPU. Both promises stayed pending with no error. Six overlaps with a pause between runs did not repeat it.

Most likely the author's ad-hoc loader met one of these. That is an inference.

**The q8 file was also the wrong file.** On WASM it gives different and worse answers than the WebGPU file: the chat model does not stop after "The capital of France is Paris." and runs into the 40-token limit; the base model does say "Paris"; `hello` gives the base model Chinese characters. The lesson's story would fail for those readers.

### What changed

- **`js/model-worker.js` (new).** Every attempt to load a model gets its own web worker, with its own copy of the library. A failed or stuck model is thrown away and cannot affect another. The page stays responsive while WASM computes.
- **`js/local-model.js`.**
  - New kind `chat`, and `localModel.chatText(kind, messages)`, which returns the text made by the model's own template.
  - `small` and `chat` use `q4f16` on WASM as well as on WebGPU: the same file, so a fallback needs no second download.
  - Starting may take 60 s on WebGPU, then WASM is tried; 180 s on WASM. A later pass that takes over 60 s is stopped with a plain message, and the model can be loaded again.
  - `onProgress` gets a `text`: MB so far, then "Starting the model… 12 seconds so far", and a sentence when the graphics card was given up.
- **`js/versions.js`** (`chatLm`), **`js/components/model-play.js`** (shows that `text`), **`AUTHORING.md`** ("The local model").

**Trade-off.** On WASM `small` is now slower per pass (about 0.2 to 0.8 s here; q8 took about 0.1 to 0.25 s). A key/value cache would cut a 40-token reply to about half. It was left out because the site teaches that the loop re-reads everything.

**Download size of `chat`.** Weights 117,691,126 bytes, tokenizer 0.6 MB compressed, runtime 5.7 MB: 124 MB. Both models together: about 242 MB, because the runtime is fetched once. The lesson's "about 240 MB" is right on both backends.

### Tests of the shared change

| Test | Result |
|---|---|
| First visit, incognito, empty cache, no WebGPU, real clicks | Ready in 20.8 s, of which about 1 s is starting each model. Longest page freeze 0.1 s |
| Send to both on WASM | 17 s, tokens appear as they are made |
| `tiny`, `small`, `chat`, `embed` loaded at the same time | All ready |
| `tiny` and `embed`, old code against new | Identical logits, cosines and sampled text |
| Graphics card refuses to start | Falls back to WASM; `tiny` still loads |
| Graphics card never answers (limit shortened for the test) | The count is shown, then WASM starts and works |
| A pass that never returns (limit shortened) | Stopped with a message; a new load works |
| `run-a-tiny-model`, `sampling`, `embeddings-map` | Load and run as before |

The refusal, hang and stuck-pass tests were simulated. The first two were run when WASM still used q8. **Not tested:** Safari, Firefox, a real phone, a machine with little memory.

## Widget `<kinds-play>` and flow `three-lanes`

Tested at 1280 and 390 px. No sideways scrolling at either width.

| Default prompt | Spec | WebGPU | WASM |
|---|---|---|---|
| base, raw | 7 in, 40 out, limit | same | same counts; "The capital is the capital of the country." appears three times, not twice |
| chat, template | 37 in, 8 out, end marker | same | same text |
| chat, raw | 7 in, 1 out, end marker | same | same |
| base, template | 37 in, 40 out, contains `assistant` | same | same text |

- `hello` and the pens question match the spec on WebGPU. On WASM only the base model's reply to `hello` differs (`-123456.123456…`). The pens question was not run on WASM with the final file.
- The twelve recordings (three prompts, both models, template on and off) were made again today through the site's own code.
- Also checked: Stop, an empty prompt, a prompt that is too long, HTML and Hindi in the prompt, a custom prompt with Show a recording, the few-shot prompt from Go deeper (the base model writes ` Paris`, then invents more questions).
- Flow: all ten steps for the three presets; both questions, one answered wrongly and one rightly; the waiting message for a custom prompt, then step 1 of the flow after a live run. The later steps were not walked with a live custom prompt.

**Differences from the spec**

- Step 10 says "Same question: 40 tokens, 8 tokens and 161 tokens". The spec's "that never answer" would be false for some live runs.
- For a custom prompt the reasoning lane shows the pens question as its input, because that is what the recording answered.
- The label in each lane is short ("recording · Qwen3-0.6B · 25 Dec 2026"). The full settings are in the data of the box, and on each panel in Play.
- If the chat model reaches the limit, step 8 says so.
- A Stop button was added. Prompts over 180 tokens are refused with a message.

## Cells

Every cell was run with its own buttons at 390 and at 1280 px.

| Cell | Untouched starter | Solution |
|---|---|---|
| `s1-render` | Fails: "Fill the ____ gap first", names the line | Passes |
| `s2-split` | Same | Passes |
| `s3-bill` | Same | Passes |
| `b2-cell` (no check) | Runs cleanly; the second run in the text gives 3088/88 and 1024/0 | |
| `d0-switch` | Same as above | Passes |
| `d1-history` | Same | Passes |
| `d2-fewshot` | Same | Passes |

One likely wrong answer each in `s1-render`, `s2-split`, `s3-bill` and `d1-history` was caught with a message that names the mistake. The full script was not run separately.

## Numbers in the prose

One mismatch: the 30-token cut above. These match what the page prints: 7 and 37 tokens; $0.078, $0.018 and 4.3 times; 477, 400 and 300 paid with 88, 11 and 0 seen; 19 characters; 30 characters.

| Quoted | WebGPU | WASM |
|---|---|---|
| new line "about 58%" | 57.9% | 60.0% |
| ` What` "about 2%" | 2.4% | 2.4% |
| end marker "about 93%" | 93.2% | 93.9% |

Not re-run: the Qwen3 recordings (477, 389, 88, 105 tokens and their times) and the "four tokens" of the empty thinking block. The widget uses the author's figures.

## Other notes

- `widgets/embeddings-map.js` writes its own progress text, so it does not show the seconds count. It could use `p.text`.
- `lessons/0-start/messages.md` calls the Instruct model the "small" model, as the author noted. It is now the `chat` model.
