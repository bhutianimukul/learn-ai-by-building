# Claim and link check: "Sampling: temperature and top-p"

Checked 25 December 2026. Pages were fetched again with `curl` (one also with a second fetch tool) and searched as text. Arithmetic was redone with `python3`. Numbers read from the local model in the browser, and the generated texts, were **not** re-run (that is the builder's stage).

**Verdict on Anthropic's rule:** the lesson, `run-a-tiny-model.md` and `research/llm-bridge.md` agree with the vendor pages and with each other. In `2026-10-21` any of `temperature`, `top_p`, `top_k` returns 400 on every model, even at the default. On `2023-06-01`, Claude 4.7 and later accept only `temperature` 1 and `top_p` 0.99 and no `top_k`. `run-a-tiny-model.md` states only the older-version form ("a `temperature` below 1 or a `top_p` other than `0.99` returns a 400 error. Omit both fields."), quoted correctly from the compatibility page. It is narrower, not contradictory.

## Must fix

1. **The Opus 4.7 migration guide does not exist today.** `https://platform.claude.com/docs/en/models/opus-4-7/migration-guide` returns HTTP 404 (the `.md` form too; a plain `curl` of the HTML form gets a 200 "Not Found" shell). It is in the front matter and in the Sources line of the Right now box, and it is the only listed source for the quotation "use prompting to guide the model’s behavior". The same sentence is on the live page `https://platform.claude.com/docs/en/models/opus-5-6/migration-guide` ("Omit them, and use prompting to guide the model’s behavior.") and in `.../models/haiku-5-5/migration-guide`. Replace the source in both places (title "Claude Opus 5.6 migration guide") and in section 1 of the claims sheet.
2. **Resource `hf-generation-strategies` says something the page does not do.** "Shows where the settings from this lesson go in a real library." The guide never mentions `temperature`, `top_p` or `top_k` (0 matches). It covers `do_sample`, `num_beams`, greedy, sampling, beam search and custom methods. Drop that sentence, or say "Shows how to switch between greedy, sampling and beam search".
3. **Gemini does not simply ignore the three fields.** Google's "What's new in Gemini 3.6" page: "The Interactions API silently ignores in-range `temperature` and `top_p` values with HTTP `200` and no warning. Passing `top_k` or out-of-range values returns HTTP `400`. Future models may return HTTP `400` for any custom value." The "silently ignored" sentence is from the `generateContent` reference, for 3.6 Flash and newer.
   - What's new entry "Gemini 3.5 Flash and newer ignore temperature, top_p and top_k" is wrong for `top_k` on the Interactions API, and for 3.5 Flash on `generateContent` nothing read says "ignored". Suggested title: "Gemini 3.5 Flash and newer deprecate temperature, top_p and top_k"; add the 400 case to `what`.
   - Lesson, Right now box: add the Interactions API behaviour to the Google bullets, and change "one ignores the field without telling you" to "one ignores it or rejects it, depending on the field and the API".

## Should fix

1. **"the newest models of all three vendors sample with settings you cannot change"** is too wide for OpenAI. The GPT-6 guide says "When reasoning effort is not `none`, remove `temperature`, `top_p`, and `top_logprobs`", and that GPT-6.1 Terra and GPT-6 Luna support `none`. Both are in the current family, and `run-a-tiny-model.md` says so. Say "the newest flagship models" (also the bullet "On the newest hosted models you often cannot set temperature at all" is fine as written).
2. **"Vendors say so in writing" about temperature 0.** Only Anthropic's glossary speaks about temperature 0. OpenAI's "Determinism is not guaranteed" is about `seed`; vLLM's sentence is about reproducibility in general; the Google pages read say nothing. Fix three places: the "Temperature 0 means greedy" bullet, the interview answer ("The vendors' documents say…") and recall r3 ("The vendors say outputs can vary at temperature 0"). Say "Anthropic's documentation says…".
3. **Min-p's results are disputed, and the lesson does not say so.** arXiv [2506.13681](https://arxiv.org/abs/2506.13681), "Min-p, Max Exaggeration: A Critical Analysis of Min-p Sampling in Language Models" (16 June 2025). Its abstract: "We conclude that evidence presented in the original paper fails to support claims that min-p improves quality, diversity, or a trade-off between quality and diversity." Add one sentence after "who report that it helps". Exam rubric 6 also says min-p "suits high temperatures"; soften it. The min-p mechanism itself is unaffected.
4. **GPT-6.3 "Inferred" bullet can cite better evidence**, and then matches `run-a-tiny-model.md`. The GPT-6.2 Astra guide says to "omit `temperature`, `top_p`, and `top_logprobs`" (`developers.openai.com/api/docs/guides/latest-model/gpt-6.2-astra.md`); the GPT-6.3 guide says "You can keep most other API settings" (`.../gpt-6.3-astra.md`). The label stays Inferred.
5. **Repetition penalty "lowers the score of every token that already appeared".** llama.cpp only looks back a window: `repeat_last_n`, "Default: `64`". Say "that appeared recently, or anywhere so far, depending on the stack".
6. **Glossary `greedy-decoding`** (owned by `run-a-tiny-model`, linked from this lesson) says "The same input then gives the same text every time." This lesson teaches the opposite for hosted models. Suggest: "Greedy picking uses no random number; hosted models can still vary."
7. **Presence penalty quotation has no named source** in the text. It is Google's wording, like the frequency one; say so. (The page's sentence continues "(after the first)".)

## Could not open

- `https://platform.claude.com/docs/en/models/opus-4-7/migration-guide`: HTTP 404 (Must fix 1).

Every other link in the lesson, the front matter and the ten resources opened.

## The claims sheet's "Could not confirm" items

| Item | My result |
|---|---|
| Why the dials were removed or restricted | Still no stated reason on any page read. One related fact: Anthropic's [text watermark page](https://platform.claude.com/docs/en/build-with-claude/text-watermark) says a non-default `temperature`, `top_p` or `top_k` on older models "might not carry the watermark". It does not say this is why they were removed. "Not public" stands. |
| GPT-6.3 Astra and sampling fields | No sentence names it. See Should fix 4. Inferred stands. |
| Whether Google's `seed` repeats output | Not found. The reference only says "Seed used in decoding. If not set, the request uses a randomly generated seed." Stands. |
| How vendors enforce a schema | Nothing beyond "compiles JSON schemas into grammars" and "constrains". Inferred stands. |
| vLLM's order of stages | Not confirmed: the sampler file I tried returned 404, and I did not search further. "not stated in the file we read" stands. |
| Karpathy chapter for temperature or top-p | Not searched further. The two cited chapters exist with those times and titles. |
| In the wild | No card; nothing to check. |
| Cells in Pyodide, widget | Not a claim check. Not tested. |

## Claims and links

| Claim / link | Result |
|---|---|
| Anthropic API versions: parameters removed, 400 on every model | Opens. Word for word. |
| Migration to 2026-10-21: defaults, temperature 1.0, "No other setting replaces it", 400 even at default | Opens. Word for word. Release date 21 Oct 2026 matches the release notes. "current SDK major versions no longer have the parameters" matches. |
| Thinking configuration: table of accepted values; "returns a 400 error on every model in the table" | Opens. Table and quotation match. |
| Messages reference lists no seed, no beam | Confirmed by absence. |
| Glossary: non-determinism at temperature 0 | Word for word. |
| Opus 4.7 migration guide | **404.** |
| Structured outputs: "The API compiles JSON schemas into grammars" | Matches. |
| Compatibility page quotation used in `run-a-tiny-model.md` | Matches. |
| OpenAI Responses: range 0 to 2, default 1, "altering this or `top_p` but not both", omit-temperature and explicit-1 sentences; no `top_k`, no `seed` | All match. |
| OpenAI Chat Completions: `seed` "Deprecated", "Determinism is not guaranteed"; penalties -2.0 to 2.0, default 0; `logit_bias` -100 to 100 and quotation | All match. |
| OpenAI reasoning guide: remove both fields; "Keeping either can cause another HTTP 400 error"; GPT-6.3 Astra low to max, no `none` listed | Match. The example is for `gpt-5.4`. |
| OpenAI: GPT-6.3 Astra is the current flagship | Models page: "our flagship model". |
| OpenAI Structured Outputs "constrains" | Matches. |
| Google generateContent: range, "silently ignored" on temperature, topP, topK; `seed`; both penalty sentences | Match. |
| Google 3.6 page: model list sentence; "To improve determinism…" | Match. See Must fix 3 for what is left out. |
| Google Carbon page: "If provided, they are ignored." | Match. |
| HF `configuration_utils.py`: defaults greedy, 1.0, 50, 1.0; "1.0 means no penalty" | Match. |
| HF `utils.py` order: temperature, (top-h, off), top-k, top-p, min-p; only when `do_sample` | Matches. Last commit 2026-12-20. |
| HF guide: beam search "best suited for input-grounded tasks…" | Matches. Page date 2026-07-31. See Must fix 2. |
| llama.cpp README: 0.8, 40, 0.95, 0.05; default sampler order ends with temperature; `logit_bias` false; "grammar-based sampling" | Match. Last commit 2026-12-24. |
| llama.cpp GBNF guide | Opens; constrains outputs. |
| vLLM `sampling_params.py`: 1.0, "Zero means greedy sampling", top_p 1.0, top_k 0, min_p 0.0 | Match. Commit 2026-12-12. |
| vLLM reproducibility quotation | Word for word. |
| nanoGPT `model.py`: temperature and top-k; "last 25 lines" | Matches (`generate` starts at line 306 of 330). |
| llama2.c `run.c`: `sample` with temperature and top-p; 973 lines | Matches. |
| Local model code `Math.exp((logits[i] - max) / temperature)` | Matches `js/local-model.js` line 235. Seed 42 first number 0.6011: recomputed. |
| Holtzman et al., arXiv 1904.09751, 22 Apr 2019, ICLR 2020, five authors | Correct. |
| Holtzman: definition of V(p); 5,000 passages, 200 tokens, GPT-2 Large; six Table 1 rows; repetition definition; both quotations; directed-generation limit; Ackley 1985 credit; fixed-k point | All match the PDF. |
| Nguyen et al., arXiv 2407.01082, 1 Jul 2024, oral at ICLR 2025; "especially at higher temperatures"; Mistral and Llama 3 | Correct. See Should fix 3. |
| Makemore video, 7 Sep 2022, chapters 24:02 and 1:18:46 | Correct, link offsets too. |
| Transformer Explainer | Opens. |
| Softmax hand table, T = 0.5 and 2 columns, 11.11, 5.37, 0.506 | Recomputed, match. |
| Ten-score list: 151.94; 69.7/22.7; top-k 3; top-p 0.9 (92.5%); T = 2 values | Match. |
| Step 5 counts 721/205, 776/224, 424, 1,000 with `seed=1` | Recomputed, match. |
| Entropy 0.48, 1.33, 2.60, 3.22 bits; "like 2.5", "like 6"; 0.9/0.1 = 0.469; 8.3 bits ≈ 300 | Match. |
| `exp(1.12)` 3.06, ratios 9.4 and 1.75, `exp(10)` ≈ 22,000, 946, 7.39 | Match. |
| Min-p cell 7 and 2, bar 8.2%, bird 8.0%; order cell 7 and 2; bias cell girl 0.0%; top-k 5 then top-p 95% | Match. |
| Catch-ups `softmax`, `temperature`, `top-p` | Arithmetic and check answers correct (0.73, down, 2). |
| Glossary entries added (`sampler`, `top-k`, `top-p`, `min-p`, `entropy`, `beam-search`, `logit-bias`, `repetition-penalty`, `temperature`) | Consistent with the lesson. `entropy` 0.47 bits correct. |
| Summary note text | No vendor claims; numbers match. |
| Labels | Documented and Inferred labels are fair. "Not public" on the reason is right. |

### Statements with no listed source (acceptable unless noted)

- Why temperature 0 can still vary (limited precision, other requests sharing the machine). No link is given. The vLLM reproducibility page supports the scheduling part ("batch invariance to make the outputs insensitive to scheduling").
- "Every library softmax does this" (subtract the maximum) and "Real samplers work this way". Only the site's own code is shown. Consider "Library softmax functions usually do this".
- "The sampler still runs, with settings the vendor chose" about closed models has no label. It is Inferred.
- Model-read numbers and generated texts rest on the claims sheet's own run.
