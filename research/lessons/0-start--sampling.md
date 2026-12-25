# Verified claims sheet: "Sampling: temperature and top-p"

Compiled 25 December 2026. Every source below was opened on that date.

**How the checks were done.** Vendor and library pages were fetched with `curl` and read as raw text or Markdown (the Anthropic, OpenAI and Google docs serve `.md` or plain HTML that greps cleanly), so quotations are copied from the page, not from a summarising tool. The paper was read from the arXiv PDF with `pdftotext`. GitHub file dates are the last commit date from the GitHub API. Model numbers were read from TinyStories-3M running in the built-in browser on the local site (WASM backend, the q8 file), through `js/local-model.js`. Python outputs were produced on local Python 3.14.3 by running each cell the way the browser does (uses, setup, needs, code, check). Nothing was installed.

**Labels.** *Documented*: the page states it. *Read from file*: read in the linked source file. *Ran*: output of code run locally. *Model*: read from the local model in the browser.

---

## 1. Anthropic (Claude API)

- **Claim.** In API version `2026-10-21` the three sampling parameters are removed and rejected on every model. *Documented.* Quote: "The `temperature`, `top_p`, and `top_k` request parameters are removed. A request that sends any of them returns a 400 error on every model." URL: https://platform.claude.com/docs/en/api/versioning (undated page).
- **Claim.** Without them a request samples at the defaults; nothing replaces a lowered temperature. *Documented.* Quotes: "In `2026-10-21`, a request that sends `temperature`, `top_p`, or `top_k` returns a 400 error, even at the parameter’s default value." · "Without these parameters, a request samples with their defaults, including a `temperature` of 1.0, the same as a `2023-06-01` request that leaves them out. Models that already accept only the defaults, such as Claude 4.7 and later models, sample as before. On models that accept other values, such as Claude Sonnet 4.6, a request that lowered `temperature` for more consistent output loses that effect. No other setting replaces it." URL: https://platform.claude.com/docs/en/api/migration-2026-10-21 (section "Sampling parameters are removed").
- **Claim.** The table of accepted values on `2023-06-01`. *Documented.* The page's table, row by row: `2026-10-21` · All · None · None · None. `2023-06-01` · Claude 4.7 and later models, Claude Mythos Preview · Only 1 · Only 0.99 · None. `2023-06-01` · Claude Opus 4.6, Claude Sonnet 4.6, Claude Opus 4.5, Claude Haiku 4.5, with thinking · Only 1 · 0.95–1 · None. `2023-06-01` · The same four models, without thinking · 0–1 · 0–1 · 0 or more. Then: "Any other value returns a 400 error." · "A request that has both `temperature` and `top_p` returns a 400 error on every model in the table, even at the defaults. `top_k` can be combined with either one." URL: https://platform.claude.com/docs/en/build-with-claude/thinking/reference/configuration (section "Sampling parameters").
- **Claim.** The Messages reference lists no `temperature`, `top_p`, `top_k` or seed. *Documented by absence*: the 164 KB Markdown of https://platform.claude.com/docs/en/api/messages/create contains none of the four words as a parameter.
- **Claim.** Temperature 0 is not a promise of identical output. *Documented.* Quote: "Users might encounter non-determinism in APIs. Even with temperature set to 0, the results will not be fully deterministic, and identical inputs might produce different outputs across API calls. This applies both to Anthropic’s first-party inference service and to inference through third-party cloud providers." URL: https://platform.claude.com/docs/en/about-claude/glossary (entry "Temperature").
- **Claim.** The advice in place of the parameters is prompting. *Documented.* Quote: "Sending `temperature`, `top_p`, or `top_k` can return a 400 error, even at the default value. Omit them, and use prompting to guide the model’s behavior." URL: https://platform.claude.com/docs/en/models/opus-5-6/migration-guide (the Opus 4.7 guide first cited here returned 404 at the claim check; the same sentence is on the Opus 5.6 page). The Fable 5.2 guide says: "Omit `temperature`, `top_p`, and `top_k`, as on Claude Fable 5.1."
- **Claim.** Structured outputs are compiled to grammars. *Documented.* Quote: "The API compiles JSON schemas into grammars that are cached separately from message content". URL: https://platform.claude.com/docs/en/build-with-claude/structured-outputs
- **Release date of the API version.** The release notes list "We’ve released API version `2026-10-21`" under the heading "October 21, 2026". URL: https://platform.claude.com/docs/en/release-notes/overview (used for the What's new entry).

## 2. OpenAI

- **Claim.** Responses API `temperature` and `top_p`. *Documented.* Quotes: "temperature: optional number or null (default: 1) What sampling temperature to use, between 0 and 2. Higher values like 0.8 will make the output more random, while lower values like 0.2 will make it more focused and deterministic. We generally recommend altering this or top_p but not both. When creating a response or chat completion, omit temperature if your model and reasoning effort require the default of 1. minimum 0 maximum 2" · "top_p: optional number or null (default: 1) An alternative to sampling with temperature, called nucleus sampling, where the model considers the results of the tokens with top_p probability mass. So 0.1 means only the tokens comprising the top 10% probability mass are considered. … The schema lists 1 as the default. When creating a response or chat completion, omit top_p to use the default for your model and API. Responses can reject an explicit 1 with reasoning enabled. Chat Completions can reject 0 even with reasoning disabled." URL: https://developers.openai.com/api/reference/resources/responses/methods/create (the address https://developers.openai.com/api/docs/api-reference/responses/create redirects here).
- **Claim.** The Responses reference has no `top_k` and no `seed`. *Documented by absence* (neither word appears as a parameter in the page text).
- **Claim.** Reasoning and sampling fields. *Documented.* Quote: "For a text request without tools using `gpt-5.4`, both APIs reject `minimal`. Choose `low` to keep reasoning enabled. If you also set `temperature` to `0.5` and `top_p` to `0.8`, remove both sampling fields. Keeping either can cause another HTTP 400 error. In the Responses API, setting `top_p` to `1` can fail even when the same request succeeds without it." URL: https://developers.openai.com/api/docs/guides/reasoning (section "Reasoning effort").
- **Claim.** GPT-6.3 Astra's reasoning effort. *Documented.* Quote: "For a text request without tools using `gpt-6.3-astra`, set `reasoning_effort` in Chat Completions to `low`, `medium`, `high`, or `xhigh`. … The Responses API accepts those four values and `max` for `reasoning.effort`. When you omit effort in either API, the model defaults to `medium`." Same page. **Inferred** in the lesson: that the sampling dials must stay at their defaults on GPT-6.3 Astra. No sentence says so for that model by name.
- **Claim.** `seed` in Chat Completions. *Documented.* Quote: "seed: optional integer or null Deprecated. This feature is in Beta. If specified, our system will make a best effort to sample deterministically, such that repeated requests with the same seed and parameters should return the same result. Determinism is not guaranteed, and you should refer to the system_fingerprint response parameter to monitor changes in the backend." URL: https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create
- **Claim.** Penalties and logit bias (Chat Completions). *Documented.* Quotes: "frequency_penalty: optional number or null (default: 0) Number between -2.0 and 2.0. Positive values penalize new tokens based on their existing frequency in the text so far, decreasing the model’s likelihood to repeat the same line verbatim." · "presence_penalty … Number between -2.0 and 2.0. Positive values penalize new tokens based on whether they appear in the text so far, increasing the model’s likelihood to talk about new topics." · "logit_bias … Accepts a JSON object that maps tokens (specified by their token ID in the tokenizer) to an associated bias value from -100 to 100. Mathematically, the bias is added to the logits generated by the model prior to sampling." Same URL.
- **Claim.** Structured Outputs wording. *Documented.* Quote: "Structured Outputs constrains completed, non-refusal model output to your supplied JSON Schema." URL: https://developers.openai.com/api/docs/guides/structured-outputs

## 3. Google (Gemini API)

- **Claim.** `temperature`, `topP`, `topK` on current models. *Documented.* Quotes: "**temperature**: `number` Optional. Controls the randomness of the output. … Values can range from [0.0, 2.0]. This field is no longer supported and is silently ignored on Gemini 3.6 Flash and newer models." The sentence "This field is no longer supported and is silently ignored on Gemini 3.6 Flash and newer models." also ends the `topP` and `topK` entries. URL: https://aistudio.google.com/api-reference/generate-content (ai.google.dev/api/generate-content redirects here).
- **Claim.** Which models. *Documented.* Quote: "Gemini 3.5 Flash, Gemini 3.5 Flash-Lite, Gemini 3.6 Flash, Gemini 3.7 Flash, Gemini 3.8 Flash, and all Gemini 4 models deprecate `temperature`, `top_p`, and `top_k`. The Interactions API silently ignores in-range `temperature` and `top_p` values with HTTP `200` and no warning. Passing `top_k` or out-of-range values returns HTTP `400`. Future models may return HTTP `400` for any custom value. **Remove these parameters from all requests.**" · "To improve determinism, define a system instruction with explicit rules for your specific use case." URL: https://aistudio.google.com/docs/whats-new-gemini-3.6
- **Claim.** Gemini Carbon. *Documented.* Quote: "**Remove sampling parameters:** Remove `temperature`, `top_p`, and `top_k` from your requests. If provided, they are ignored." URL: https://aistudio.google.com/docs/whats-new-gemini-4-carbon
- **Claim.** `seed`. *Documented.* Quote: "**seed**: `integer` Optional. Seed used in decoding. If not set, the request uses a randomly generated seed." Same reference page.
- **Claim.** Penalty wording used in Go deeper. *Documented.* Quotes: "Presence penalty applied to the next token's logprobs if the token has already been seen in the response. This penalty is binary on/off and not dependant on the number of times the token is used (after the first)." · "Frequency penalty applied to the next token's logprobs, multiplied by the number of times each token has been seen in the respponse so far." (spelling as on the page). Same reference page.
- **No beam setting.** The word "beam" does not appear in the Anthropic Messages reference, the OpenAI Responses reference or the Google generateContent reference. *Documented by absence.*

## 4. Open stacks

- **Hugging Face defaults.** *Read from file.* "temperature … If it isn't set, the default value is 1.0" · "top_k … the default value is 50." · "top_p … If set to float < 1, only the smallest set of most probable tokens with probabilities that add up to `top_p` or higher are kept for generation. … the default value is 1.0" · "min_p … Minimum token probability, which will be scaled by the probability of the most likely token." · "repetition_penalty … 1.0 means no penalty." URL: https://github.com/huggingface/transformers/blob/main/src/transformers/generation/configuration_utils.py
- **Hugging Face order.** *Read from file.* In `_get_logits_processor`, under `if generation_config.do_sample:`, the processors are appended in this order: `TemperatureLogitsWarper`, `TopHLogitsWarper`, `TopKLogitsWarper`, `TopPLogitsWarper`, `MinPLogitsWarper`, then typical, epsilon, eta. `RepetitionPenaltyLogitsProcessor` is added earlier. URL: https://github.com/huggingface/transformers/blob/main/src/transformers/generation/utils.py (last commit 2026-12-20).
- **Hugging Face guide.** *Documented.* Quotes: "Greedy search is the default decoding strategy. It selects the next most likely token at each step." · "it breaks down when generating longer sequences because it begins to repeat itself" · "Beam search keeps track of several generated sequences (beams) at each time step. … It is best suited for input-grounded tasks, like describing an image or speech recognition." URL: https://huggingface.co/docs/transformers/generation_strategies (source file last changed 2026-07-31).
- **llama.cpp defaults and order.** *Documented.* "`temperature`: Adjust the randomness of the generated text. Default: `0.8`" · "`top_k` … Default: `40`" · "`top_p` … Default: `0.95`" · "`min_p`: The minimum probability for a token to be considered, relative to the probability of the most likely token. Default: `0.05`" · "`--samplers SAMPLERS` samplers that will be used for generation in the order, separated by ';' (default: penalties;dry;top_n_sigma;top_k;typ_p;top_p;min_p;xtc;temperature)" · "`grammar`: Set grammar for grammar-based sampling." · "`logit_bias` … Setting the value to false, `\"logit_bias\": [[15043,false]]` ensures that the token `Hello` is never produced." URL: https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md (last commit 2026-12-24). The README gives two different defaults for `repeat_penalty` (1.1 in the endpoint section, 1.00 in the flag table), so the lesson quotes neither.
- **llama.cpp grammars.** *Documented.* "GBNF (GGML BNF) is a format for defining formal grammars to constrain model outputs in `llama.cpp`. For example, you can use it to force the model to generate valid JSON". URL: https://github.com/ggml-org/llama.cpp/blob/master/grammars/README.md
- **vLLM.** *Read from file.* `temperature: float = 1.0` "Controls the randomness of the sampling. Lower values make the model more deterministic, while higher values make the model more random. Zero means greedy sampling." · `top_p: float = 1.0` · `top_k: int = 0` "Set to 0 (or -1) to consider all tokens." · `min_p: float = 0.0` · `repetition_penalty: float = 1.0` "Values > 1 encourage the model to use new tokens". URL: https://github.com/vllm-project/vllm/blob/main/vllm/sampling_params.py (last commit 2026-12-12). *Documented*: "vLLM does not guarantee the reproducibility of the results by default, for the sake of performance." and "Even with the above settings, vLLM only provides reproducibility when it runs on the same hardware and the same vLLM version." URL: https://docs.vllm.ai/en/latest/usage/reproducibility/
- **nanoGPT.** *Read from file.* `generate(self, idx, max_new_tokens, temperature=1.0, top_k=None)`: `logits = logits[:, -1, :] / temperature`, then the top-k crop to `-float('Inf')`, `F.softmax`, `torch.multinomial`. URL: https://github.com/karpathy/nanoGPT/blob/master/model.py (last commit 2023-06-14).
- **llama2.c.** *Read from file.* `sample()`: `if (sampler->temperature == 0.0f)` argmax, else divide the logits by the temperature, softmax, a random "coin", then `sample_mult` or `sample_topp`. URL: https://github.com/karpathy/llama2.c/blob/master/run.c (last commit 2023-11-28).

## 5. Papers and the video

- **Holtzman, Buys, Du, Forbes, Choi, "The Curious Case of Neural Text Degeneration".** arXiv 1904.09751. Submitted 22 Apr 2019, v2 14 Feb 2020, "Published as a conference paper at ICLR 2020". *Read from the PDF.*
  - Definition: "we define its top-p vocabulary V(p) ⊂ V as the smallest set such that" the probabilities sum to at least p (equation 2).
  - Setup: "We perform experiments using the Large model (762M parameters). Our analysis is based on generating 5,000 text passages, which end upon reaching an end-of-document token or a maximum length of 200 tokens."
  - Table 1, column "Repetition %": Human 0.28, Greedy 73.66, Beam b=16 28.94, Pure Sampling 0.22, Top-k=40 0.78, Nucleus p=0.95 0.36. HUSE: Nucleus 0.97 (highest). Figure 9 defines the measure: "how often different decoding methods get “stuck” in loops within the first 200 tokens. A phrase (minimum length 2) is considered a repetition when it repeats at least three times at the end of the generation."
  - Quotes: "pure sampling — sampling directly from the probabilities predicted by the model — results in text that is incoherent and almost unrelated to the context." · "This unreliable tail is composed of tens of thousands of candidate tokens with relatively low probability that are over-represented in the aggregate." · "The results in Table 1 shows that Nucleus Sampling obtains the highest HUSE score".
  - Limits, from section 2.2: the work is about open-ended generation; in "directed generation" such as translation, "since output is tightly scoped by the input, repetition and genericness are not as problematic".
  - Temperature credit: "shape a probability distribution through temperature (Ackley et al., 1985)"; the reference is "A learning algorithm for boltzmann machines", Cognitive Science 9(1), 1985.
- **Nguyen, Baker, Neo, Roush, Kirsch, Shwartz-Ziv, "Turning Up the Heat: Min-p Sampling for Creative and Coherent LLM Outputs".** arXiv 2407.01082, submitted 1 Jul 2024, v8 20 Nov 2025, "Oral presentation at ICLR 2025". *From the abstract*: "improves both the quality and diversity of generated text across different model families (Mistral and Llama 3) and model sizes (1B to 123B parameters), especially at higher temperatures" · "adopted by popular open-source LLM frameworks, including Hugging Face Transformers, VLLM, and many others".
- **Karpathy, "The spelled-out intro to language modeling: building makemore".** https://www.youtube.com/watch?v=PaCmpygFfXo, published 2022-09-07. Chapters read from the video description: "00:24:02 sampling from the model" and "01:18:46 transforming neural net outputs into probabilities: the softmax". Link offsets 1442 s and 4726 s.

## 6. Numbers from the local model (TinyStories-3M, WASM, read 2026-12-25)

Prompt `Once upon a time, there was a little` (9 tokens). Vocabulary 50,257.

| Rank | id | piece | logit | probability at T = 1 |
|---|---|---|---|---|
| 1 | 2576 | ` girl` | 18.9238 | 66.87% |
| 2 | 2933 | ` boy` | 17.7970 | 21.67% |
| 3 | 6512 | ` bird` | 15.6467 | 2.52% |
| 4 | 44915 | ` bunny` | 14.9291 | 1.23% |
| 5 | 3290 | ` dog` | 14.6211 | 0.91% |
| 6 | 22045 | ` duck` | 14.2912 | 0.65% |
| 7 | 6842 | ` bear` | 14.2427 | 0.62% |
| 8 | 22746 | ` rabbit` | 14.1296 | 0.55% |
| 9 | 10211 | ` mouse` | 13.7591 | 0.38% |
| 10 | 5916 | ` fish` | 13.6025 | 0.33% |

- Top ten together: 95.74% at T = 1; 99.99% at T = 0.5; 31.91% at T = 2.
- ` girl`: 90.31% at T = 0.5, 13.04% at T = 2. ` boy`: 9.48% and 7.42%.
- Tokens kept by top-p 0.9: 3 at T = 1 (renormalised 73.43%, 23.80%, 2.77%), 1 at T = 0.5, 1,420 at T = 2. Top-p 0.95 at T = 1 keeps 8.
- Top-k 2 at T = 1: 75.52% and 24.48%. Top-k 5 then top-p 0.9: 2 tokens kept.
- Entropy at T = 1: 1.82 bits.
- Other prompts, T = 1: `They all lived happily ever` → ` after` 98.1%, top-p 0.9 keeps 1, entropy 0.22 bits, top 40 hold 99.8%. `The cat sat on the` → ` grass` 9.0%, top-p 0.9 keeps 251, top 40 hold 66.6%. `Tom was scared of the` → entropy 8.27 bits, top-p 0.9 keeps 549.
- First number of `LA.model.rng(42)`: 0.6011.
- Generated text, 20 new tokens, same picks as `localModel.generate` (computed with `next` + `sample` + `rng`, because `generate` waits on a timer that background tabs throttle):
  - T = 0, any seed: `Once upon a time, there was a little girl named Lily. She loved to play outside in the sunshine. One day, she saw a big`
  - T = 1, seed 42: `… girl named Amy. She was very eager to explore the park with her mom. One day, while`
  - T = 2, seed 42: `… snail. Thin remains the distant texture holes company-made Benepine hills that?". Any ominous, Child`
  - T = 2, top-k 40, seed 42: `… duckling when all of his friends called he would be. She wanted to see his mommy in`
  - T = 1, top-k 1, seed 42 and T = 1, top-p 0.1, seed 42: both equal the T = 0 text.
  - T = 2, top-k 1, seed 42: the T = 0 text. T = 2, top-p 0.1, seed 42: `… girl named Lily. She loved to play outside in the sun. One day, she saw a pretty`
  - Prompt `Once upon a time, there was a big`, T = 1, seed 42: `… big boat. It was very high and could catch far away animals. One day, the boat saw a`. First pick ` boat` had 0.8%. Top of that list: `,` 25.1%, ` dog` 4.1%, ` tree` 3.8%.

## 7. Numbers from the Python cells (Ran, Python 3.14.3)

`LOGITS` = the ten logits above rounded to two decimals, in alphabetical order of the words. Treated as the whole vocabulary.

- Sum of the scores: 151.94.
- `softmax([2, 1, 0])` = 0.665, 0.245, 0.090. At T = 0.5: 0.867, 0.117, 0.016. At T = 2: 0.506, 0.307, 0.186.
- `softmax(LOGITS)`: girl 69.7%, boy 22.7%, bird 2.6%, bunny 1.3%, dog 0.9%, duck 0.7%, bear 0.6%, rabbit 0.6%, mouse 0.4%, fish 0.3%.
- At T = 2: girl 40.8%, boy 23.3%, bird 8.0%, bunny 5.6%, dog 4.8%, duck 4.0%, bear 3.9%, rabbit 3.7%, mouse 3.1%, fish 2.9%. At T = 0.1 girl prints as 100.0%.
- `top_k(softmax(LOGITS), 3)`: 73.3%, 23.9%, 2.8%. `top_p(softmax(LOGITS), 0.9)`: girl 75.4%, boy 24.6% (they hold 92.5% before the cut).
- Step 5, `seed=1`, 1,000 draws: T = 1 `{'girl': 721, 'boy': 205, 'bird': 30, 'bunny': 13, 'bear': 7, 'dog': 7, 'duck': 5, 'rabbit': 5, 'fish': 4, 'mouse': 3}`; p = 0.9 `{'girl': 776, 'boy': 224}`; T = 2 `{'girl': 424, 'boy': 216, 'bird': 75, …, 'mouse': 24}`; T = 0 `{'girl': 1000}`.
- Entropy cell: 0.48, 1.33, 2.60 and 3.22 bits at T = 0.5, 1, 2, 5 (like 1.4, 2.5, 6.0 and 9.3 equally likely tokens).
- Min-p cell at T = 2: top-p 0.9 keeps 7, min-p 0.2 keeps 2 (bar 8.2%, bird 8.0%).
- Order cell: temperature then top-p keeps 7; top-p then temperature keeps 2 (63.6% and 36.4%).
- Bias cell: boy 65.7%, duck 14.5%, girl 0.0%.
- `math.exp(709)` works and `math.exp(710)` raises `OverflowError: math range error`. 18.92 ÷ 0.02 = 946.
- Ratios in "Where softmax comes from": `exp(1.12)` = 3.06, `exp(2.24)` = 9.39, `exp(0.56)` = 1.75, `exp(10)` = 22,026.

---

## Widget and flow spec

One file, `widgets/sampling.js`. It defines the custom element `<sample-dials>` and registers the flow `sample-step`. The lesson uses them as:

```html
<sample-dials id="sd" from="#mp-samp"></sample-dials>
<flow-player flow="sample-step" input-from="#sd" title="From scores to one token"></flow-player>
```

The same pattern as `<gen-loop id="gl">` plus `flow="generate-loop"` in `widgets/run-a-tiny-model.js`.

### `<sample-dials>`

A compact strip of controls that owns the flow's input.

- **Attributes.** `from`: selector of the `<model-play>` whose prompt it follows. Optional starting values `temperature` (default 1), `top-k` (default 0, off), `top-p` (default **0.9**, so that the cut steps and the first question exist on first view), `seed` (default 42).
- **Controls**, keyboard usable, labelled like `<model-play>`'s: Temperature slider 0 to 2, step 0.05, shows "0 (always the top token)" at 0. Top-k slider 0 to 100, 0 shows "off". Top-p slider 0.05 to 1, step 0.05, 1 shows "1 (off)". Seed number field with a "New seed" button. Next to the seed, a read-only line "random number r = 0.60", where `r` is the first number of `LA.model.rng(seed)`. Stop `input` events from the sliders from doing anything except updating the payload.
- **Where the scores come from.**
  - *Live.* When the model-play named by `from` fires `model-play:next` (detail `{prompt, top}`), call `await LA.model.next('tiny', prompt, {topN: 10})` and keep the full `logits` (50,257 numbers) and the ten `top` entries. Use the kind the source uses (`tiny` here). If the model is already loaded when the element connects, read the source's prompt from `.value` and do the same.
  - *Copied.* Until the model has loaded, use the ten rows of the table in section 6 of this sheet (ids, pieces with their leading space, logits to four decimals), with the prompt `Once upon a time, there was a little`, and treat them as the whole vocabulary. Show one visible line: "Copied numbers: ten scores read from this model on 2026-12-25. Load the model above to use your own prompt." The flow must say "copied" in its first caption too. This is the honest-recording rule.
- **Payload.** `.value` returns it, and every change dispatches `flow:input` on the element with it as `detail`:

```js
{ source: 'live' | 'copied', prompt, vocab,            // 50257 live, 10 copied
  logits,                                              // Float32Array (live) or the ten numbers (copied)
  top: [{id, piece, logit}],                           // ten highest, by logit descending, ties by id
  temperature, topK, topP, seed, r,
  chosen: {id, piece} }                                // from LA.model.sample(logits, {temperature, topK, topP, rng: () => r}); piece via await LA.model.piece
```

Compute `chosen` in the element, because the flow function is synchronous and the chosen token may be outside the ten shown (then its text needs `LA.model.piece`). In copied mode run the same `LA.model.sample` over the ten logits.

### Flow `sample-step`

`fn(payload)` is pure and synchronous. All numbers come from `LA.model.softmax` and `LA.model.sample` on `payload.logits`, so the flow always agrees with the Play box at the same settings: temperature, then top-k, then top-p measured against what top-k left, then one draw. With the same prompt, settings and seed, the flow's chosen token is the first token the Play box generates.

**Layout, wide (W = 720).** Left: a table with one row per shown token (ten rows, most likely first) and, in live mode, an eleventh row "50,247 other tokens". Columns appear step by step: token · score · score ÷ T · exp · probability (a bar and a percentage). Below the table: one horizontal bar from 0 to 1, the "number line", 640 wide. Give every token's bar a stable `data-id` (`tok-<id>`, and `rest` for the eleventh row) so that it travels from its table row into its slice of the number line. **Narrow (W = 360).** Stack the same things. Show only token, the current column and the bar; the number line goes under the table at full width. Show `visible()` pieces (`␣girl`) as the Play box does.

**Code panel** (`code`): the solution of cell `s5-sample`, the `sample` function only (14 lines). `line` values below refer to it: 1 `def`, 2 `if temperature == 0`, 3 `return scores.index(max(scores))`, 4 `probs = softmax(with_temperature(...))`, 5 `if k > 0`, 6 `top_k`, 7 `if p < 1`, 8 `top_p`, 9 `r = rng.random()`, 10 to 13 the walk, 14 the last `return i`.

**Steps when temperature > 0.** Captions are one line; values in braces come from the payload.

1. *Scores.* Rows show token and score (two decimals). Caption: `The model read "{prompt}" and gave each of its {vocab} tokens a score. These are the ten highest.` (copied mode: `Copied scores for "{prompt}", treated as the whole vocabulary.`). Why: "Scores are not probabilities. They do not add up to anything." Line 1. Data per row: `{token, id, score}`.
2. *Divide by the temperature.* New column score ÷ T. Caption: `Every score ÷ {T}.` Why at T < 1: "The gaps between scores get bigger."; at T > 1: "The gaps get smaller."; at T = 1: "At 1 nothing changes." Line 4. Data per row adds `"score ÷ T"`.
3. *exp.* New column, shown as a multiple of the top token's value (top = 1.00, three significant digits). Caption: `exp of each: every number is now positive.` Why: "Shown as a share of the top token's, because only the ratios matter." Line 4.
4. *Divide by the total.* Probability bars grow from zero width; percentages appear; the "other tokens" row shows its total. Caption: `÷ the total: probabilities that add up to 100%.` Line 4. Data per row adds `probability`. This step's data must not hold cumulative sums or which tokens survive.
5. *Top-k*, only when `topK > 0`. Rows beyond the k-th are struck out and dimmed (the "other tokens" row too, or its label becomes "{n} others kept" when k > 10); the kept bars grow as they are rescaled. Caption: `Top-k = {k}: keep the {k} most likely and rescale them to 100%.` Lines 5 to 6.
6. *Lay them end to end, and sweep the line*, only when `topP < 1`. **Ask before this step:** `Top-p is {p}. Adding from the top, how many tokens are needed to reach {p·100}%?` kind `number`, accept the kept count, reveal: the running sums up to the crossing token, e.g. `66.9 + 21.7 = 88.5, not yet 90. + 2.5 = 91.1. Three.` If the kept count is over 10, ask instead with `choices` `['1', '2 to 10', 'more than 10']`. Then draw: the bars travel from their rows into the number line as slices, in order; a running-sum label sits under each slice boundary; a vertical accent line labelled `p = {p}` starts at 0 and, in this same step, ends at x = p. (If the builder prefers, split into 6a "end to end, line at 0" and 6b "line sweeps to p".) Caption: `Sorted, added up from the top. The line marks {p}.` Line 8. Data per row adds `"running sum"`; data for the line: `{p, meaning: 'keep the smallest set that reaches this'}`.
7. *The cut.* Slices after the crossing token are struck out and dimmed, in the table and on the number line. Caption: `{kept} of {vocab} tokens survive. The one that crosses the line is kept.` Line 8. Data per row adds `kept: true|false`.
8. *Rescale.* The surviving slices stretch to fill the number line; percentages update. Caption: `The survivors are rescaled to add up to 100%.` Line 8. When neither cut is on, steps 5 to 8 are replaced by one step: the bars travel into the number line, caption `No cut is set, so all {vocab} tokens stay.`
9. *Draw and pick.* **Ask before this step:** `The random number is r = {r, two decimals}. Which token does it land on?` with `choices`: the first up to four surviving tokens by size, plus `another token` when more survive; accept the chosen token's shown text, or `another token`. Reveal: the slice edges, e.g. `␣girl covers 0 to 0.73, and 0.60 is inside it.` Then draw: a marker labelled `r = 0.60` drops onto the number line at x = r; the slice under it and its table row are switched `on`. Caption: `r = {r} lands on "{piece}". That token is added to the text, and the model is called again.` Lines 9 to 13. Data for the marker: `{r, seed, note: 'the first number from this seed'}`; for the chosen row: `chosen: true`.

**Steps when temperature = 0.** Steps 1 and then: 2. Caption `Temperature 0: no division, no dice. The top score wins.` (lines 2 to 3), the top row switched `on`; one ask before it: `At temperature 0, does the seed change which token is picked?` choices `['yes', 'no']`, accept `no`, reveal "No random number is drawn at 0." Two steps in total.

**Errors.** Throw `new Error('Type at least one word in the box above.')` for an empty prompt.

**Numbers to verify against** (live, prompt `Once upon a time, there was a little`, WASM; other backends differ in the last digit):

| Settings | What the flow must show |
|---|---|
| T 1, top-k off, top-p 0.9, seed 42 (the defaults) | Scores 18.92, 17.80, 15.65, 14.93, 14.62, 14.29, 14.24, 14.13, 13.76, 13.60. Probabilities 66.9%, 21.7%, 2.5%, 1.2%, 0.9%, 0.65%, 0.62%, 0.55%, 0.38%, 0.33%; others 4.3%. First ask: 3. After the cut 73.4%, 23.8%, 2.8%. r = 0.60. Chosen ` girl`. |
| T 0.5, top-p 0.9 | ` girl` 90.3%, ` boy` 9.5%. Kept 1. Chosen ` girl`. |
| T 2, top-p 0.9 | ` girl` 13.0%, ` boy` 7.4%; the ten shown hold 31.9%. Kept 1,420. Chosen ` plant` (0.2%), which is not among the ten. |
| T 2, no cut | Chosen ` snail` (0.12%). |
| T 2, top-k 40 | Kept 40. ` girl` 28.7%. Chosen ` duck`. |
| T 1, top-k 2, top-p off | 75.5% and 24.5%. Chosen ` girl`. |
| T 1, no cut, r forced to 0.99 | Chosen ` star`, outside the ten. |
| T 0 | Chosen ` girl`, two steps. |
| Copied mode, defaults | Probabilities 69.7%, 22.7%, 2.6%, …; first ask: 2; after the cut 75.4% and 24.6%; chosen ` girl`. |

## Numbers and outputs quoted in the prose

Check each against the page. "Model" numbers are written as "about" in the lesson.

- **Play.** `␣girl` about 67% at T = 1, about 90% at 0.5, about 13% at 2. Top-p 0.9: three bars not cut, and the line "3 of 50,257 tokens can be picked". Top-k 2: two bars not cut. The detail line for the top bar reads `raw score (logit) 18.92`.
- **The idea.** Hand table 0.665, 0.245, 0.090 (total 11.11); temperature table 0.867, 0.117, 0.016 and 0.506, 0.307, 0.186. "The 50,247 least likely share about 4%" (4.26%). Top five 67%, 22%, 2.5%, 1.2%, 0.9%. `They all lived happily ever`: ` after` about 98%, top-p 0.9 keeps 1. `The cat sat on the`: top token about 9%, top-p 0.9 keeps about 250 (251 on our run).
- **Code along.** Everything in section 7 above: 151.94; "about 70%" and "about 67%"; 92.5%; 89%; 721, 424, 1,000; "all ten tokens turn up".
- **Break it.** The texts in section 6: the T = 0 text; the T = 2 text beginning ` snail. Thin remains`; the top-k 40 text beginning ` duckling when all of his friends`; the top-p 0.1 at T = 2 text ending `in the sun. One day, she saw a pretty`; the two seed-42 stories (Amy, and the big boat). "` girl` about 13%, top ten about 32%" at T = 2. "First random number about 0.60". "` girl` covers 0 to 0.67". "` boat`, a token with under 1%" (0.8%). All of these need the box's seed left at 42.
- **In real models.** Every quotation is in sections 1 to 4.
- **Go deeper.** `exp(1.12)` about 3.06; 9.4 and 1.75; "about 22,000"; `exp(710)`; 946; the entropy numbers 1.33 bits and "like 2.5", "like 6"; 0.22 bits and 8.3 bits "about 300 tokens" (2^8.27 = 309); "at temperature 2, top-p 0.9 keeps about 1,400 tokens" (1,420); min-p cell 7 and 2, bar "about 8.2%", bird 8.0%; bias cell: girl 0.0%, "7.39 times"; order cell 7 and 2; "top-k 5 then top-p 0.9 keeps two … hold 95%" (88.54 ÷ 93.19); the six rows of the Holtzman table; the local model's code line `Math.exp((logits[i] - max) / temperature)` in `js/local-model.js`.
- **Recall and exam.** Recall 2: 0.5 + 0.3 = 0.8, giving 0.625 and 0.375. Exam rubric 2: 0.73, 0.88, 0.62. Rubric 3: 3 tokens and 0.50; 0.615 and 0.385; 2 tokens (0.444 + 0.278 = 0.722).

## Could not confirm

- **Why the vendors removed or restricted the dials.** None of the pages read gives a reason. The lesson says so and labels it Not public. The exam's trap question depends on this.
- **GPT-6.3 Astra and sampling fields.** No sentence names this model. The lesson labels "expect to leave both dials at their defaults" as Inferred, from the Responses reference and the reasoning guide.
- **Whether Google's `seed` makes output repeatable**, and whether current Gemini models honour it. The reference only says what the field is.
- **How the hosted vendors enforce a schema.** Anthropic says schemas are compiled "into grammars"; OpenAI says the output is constrained. That invalid tokens are removed at each step is labelled Inferred.
- **vLLM's order of stages.** Not read; the table says "not stated in the file we read".
- **A "matching Karpathy video chapter" for temperature or top-p.** None found. The makemore chapters cover seeded sampling and softmax only. The code links (nanoGPT, llama2.c) cover temperature, top-k and top-p.
- **In the wild.** No card. `research/in-the-wild.md` has no case about sampling settings, and no primary source with measured results was found for one. Left out on purpose.
- **In the browser.** Cells were run on local Python only, and the lesson was opened once to confirm that it renders (ten sections, 12 cells, 7 questions, 7 model boxes, 4 hand notes, the note and 10 resources). The widget does not exist yet, so `<sample-dials>` and the flow were not seen. No cell was run in Pyodide.

## Notes for later stages

- **After the walk-through (Stage 3).** The core was restructured: four Code along steps (`s1-softmax`, `s2-temperature`, `s3-cut`, `s4-sample`), two Break it experiments, and the top-p 0.1 experiment now in Go deeper as "A small top-p is not greedy". `needs` is `python-comprehensions` only. Details, and the numbers checked again, are in `0-start--sampling--walkthrough.md`. The notes below describe the lesson as first written.

- **Core time.** The core is about 2,450 words with 7 questions, 6 cells and 7 model boxes. My estimate is 22 to 25 minutes, over the 20 in the front matter. If it has to shrink: experiment 2 (top-p 0.1 against top-k 1) can move to Go deeper, and the two-prompt activity at the end of "Top-k and top-p" can become one prompt.
- **`show()` guard.** `code/_lib/little_logits.py` refuses to draw bars for numbers that are not probabilities. Without this, a reader who forgets the division in step 1 prints bars millions of characters wide and the tab freezes. Keep the guard.
- **`needs` chains print.** Cells 2 to 5 run the earlier cells first, and those cells print. Confirm that the browser shows only the current cell's output, as in the reference lesson.
- **`trace` on step 4.** Check that "Step through" shows `running` going 0.0, 0.5, 0.8 on the first call, before the `show` call.
- **`saves="sampler"`** on step 5, and `code/_lib/sampler.py` is the supplied version (its softmax is the overflow-safe one). Go deeper cells use `uses="little_logits,sampler"`; `d0-overflow` needs the plain softmax and so uses `needs="s1-softmax"`.
- **Break it boxes.** Seven `<model-play>` on the page share one model. Experiments 1 and 3 each have a control box *outside* the `<break-it>`, so that generating in the control does not open the "why". In experiment 2 the "why" opens after the first of the two boxes has generated.
- **Shared entries changed through `tools/add.py`.** New glossary ids: `sampler`, `top-k`, `top-p`, `min-p`, `entropy`, `beam-search`, `logit-bias`, `repetition-penalty`. Replaced: `temperature` (new text and a `loose` line; now points to this lesson) and the `lesson` field only of `softmax` and `logits` (they pointed to `0-start/just-enough-numpy`). Revert those three if the earlier lessons should keep them. Eight resources and two What's new entries were added.
- **Catch-up cards.** Written: `softmax`, `temperature`, `top-p`. Used from other authors: `next-token-prediction`, `generate-loop`, `probability-distribution-basics`, `python-comprehensions` (all exist).
- **`moving`.** The plan does not mark this lesson as moving, so `review_after` is 180 days out. The Right now box is the part that will age: all three vendors changed their sampling parameters during 2026.
- **Forward link.** `7-inference/sampling-in-depth` is linked once, from "Min-p, and other ways to cut". This lesson gives each penalty one line and leaves the serving-stack detail to that lesson.
- **Exam.** Question 12 is the one the lesson cannot answer. Questions 1, 2, 3 and 12 must not be wrong.
