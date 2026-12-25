# Claims sheet: 8-building/prompting-long-documents

Stage 1, written 2026-12-25. Every source below was opened on that date.

How each page was read:

- **Read in full, as text.** The Anthropic doc pages (fetched as Markdown by adding `.md` to the address, which returns the page itself and not an extract). Liu et al. 2023: the PDF of v3 was downloaded and converted to text with `pdftotext`, so the quotations below are from the paper's own text. The Anthropic citations announcement was opened in the preview browser and read from the page.
- **Seen only as an extract.** `WebFetch` returns a small model's extract, not the page. These were read that way, with verbatim passages requested: the three arXiv abstract pages other than Liu et al. (NoLiMa, Zhang et al., ATLAS) and the HTML of Zhang et al.; the Chroma report; Anthropic's context engineering post; the OpenAI pages; the Google pages; the Claude 2.1 blog post; the SmolLM2 paper's abstract page; the SmolLM2 `config.json`. A checker should re-open each of these and confirm the quoted words in place. Where the extract gave only a fragment of a sentence, the lesson quotes only that fragment.

## The decision about the model and what "long" means here

The site's local models are small, and the page's own model code reads at most 256 tokens per pass (`MAX_CONTEXT` in `js/local-model.js`). So no live widget can run a long prompt. The lesson uses a labelled recording, made with a harness pasted into a page (Transformers.js 4.3.2, WebGPU, `q4f16`, greedy, the model's chat template with its default system prompt, one user message).

"Long" in the recording is 20 short notes, about 850 tokens by the model's own tokenizer. That is long for nobody in production. It is the same shape as Liu et al.'s 20-document setting (about 4,000 tokens in 2023), scaled to a model with 135 million weights. The lesson says this in its opening box and again where the result is read. The design was written down before any run (`prereg.md` in the author's scratch folder; the rules are copied under "How the recording was made" below).

## Claims and sources

### Liu et al., Lost in the Middle (the paper's own text)

Source: https://arxiv.org/abs/2307.03172 (PDF of v3). Authors, in order: Nelson F. Liu, Kevin Lin, John Hewitt, Ashwin Paranjape, Michele Bevilacqua, Fabio Petroni, Percy Liang. v1 6 Jul 2023, v2 31 Jul 2023, v3 20 Nov 2023. Comments line: "18 pages, 16 figures. Accepted for publication in Transactions of the Association for Computational Linguistics (TACL), 2023".

| Claim in the lesson | Quote | Where |
|---|---|---|
| The headline finding | "performance is often highest when relevant information occurs at the beginning or end of the input context, and significantly degrades when models must access relevant information in the middle of long contexts, even for explicitly long-context models" | Abstract |
| The U shape, and the two names | "a U-shaped performance curve—models are better at using relevant information that occurs at the very beginning (primacy bias) or end of its input context (recency bias)" | Figure 1 caption |
| Middle was worse than no documents at all, for one model | "when relevant information is placed in the middle of its input context, GPT-3.5-Turbo's performance on the multi-document question task is lower than its performance when predicting without any documents (i.e., the closed-book setting; 56.1%)" | Introduction |
| The task | "k documents … exactly one of the documents contains the answer to the question and k − 1 "distractor" documents do not"; documents are "passages (chunks of at most 100 tokens) from Wikipedia"; "we adjust the order of the documents to change the position of the document that contains the answer"; Figure 1 is titled "20 Total Retrieved Documents (~4K tokens)" and its axis shows positions 1st, 5th, 10th, 15th, 20th | Section 2.1, Figure 1 |
| The scoring rule | "we use accuracy as our primary evaluation metric, judging whether any of the correct answers (as taken from the NaturalQuestions annotations) appear in the predicted output" | Section 2.1 |
| The models and their windows | "open (MPT-30B-Instruct, LongChat-13B (16K)) and closed (OpenAI's GPT-3.5-Turbo and Anthropic's Claude-1.3)"; "GPT-3.5-Turbo has a maximum context length of 4K tokens"; "Claude-1.3 has a maximum context length of 8K tokens, and Claude-1.3 (100K) has an extended context length of 100K tokens"; "We use the 0613 OpenAI model versions." | Introduction, Section 2.2 |
| A longer window did not help | "models often have identical performance to their extended-context counterparts, indicating that extended-context models are not necessarily better at using their input context" | Introduction |
| The key-value task | "All keys and values are 128-bit UUIDs"; "input contexts containing 75, 140, and 300 key-value pairs (500 examples each)"; "Claude-1.3 and Claude-1.3 (100K) do nearly perfectly on all evaluated input context lengths" (the sentence continues past the extract kept here: the checker should read the end of it) | Section 3 |
| Question before and after | "Query-aware contextualization (placing the query before and after the documents or key-value pairs) enables near-perfect performance on the synthetic key-value task, but minimally changes trends in multi-document QA"; "GPT-3.5-Turbo (16K) with query-aware contextualization achieves perfect performance when evaluated with 300 key-value pairs. In contrast, without query-aware contextualization, the worst-case performance is 45.6%" | Introduction, Section 4.2 |
| Small models showed only recency | "the U-shaped performance curve only appears in sufficiently large language models (with or without additional fine-tuning)—the 7B Llama-2 models are solely recency biased, while the 13B and 70B models exhibit a U-shaped performance curve"; "we hypothesize that prior work … did not previously observe any primacy bias in language models because the models they studied were too small (less than 1B parameters)" | Section 4.3, Appendix E |
| More retrieved documents stopped helping | "Using more than 20 retrieved documents only marginally improves reader performance (∼1.5% for GPT-3.5-Turbo and ∼1% for Claude-1.3), while significantly increasing the input context length (and thus latency and cost)" | Section 5 |
| The paper's own test for a claim of robustness | "to claim that a language model can robustly use information within long input contexts, it is necessary to show that its performance is minimally affected by the position of the relevant information in the input context (e.g., minimal difference in best- and worst-case performance)" | Introduction |
| GPT-4 was tested on a subset only | "We also evaluate GPT-4 (8K) on a subset of multidocument QA experiments, finding similar results and trends as other models (though GPT-4 has higher absolute performance)." | Footnote 5 |

### What has been measured since

| Claim in the lesson | Quote | Source |
|---|---|---|
| Chroma, July 2025: 18 models get less reliable as input grows | "their performance grows increasingly unreliable as input length grows"; "we evaluate 18 LLMs" | https://www.trychroma.com/research/context-rot , "July 14, 2025", Kelly Hong, Anton Troynikov, Jeff Huber (extract) |
| Chroma: position did not matter in their needle test | "Testing across 11 needle positions, we find no notable variation in performance for this specific NIAH task." | same (extract) |
| Chroma: a distractor hurts | "Even a single distractor reduces performance relative to the baseline (needle only)" | same (extract) |
| Chroma: a focused prompt beat the full one | "Focused prompts average to ~300 tokens"; full prompts "average out to ~113k tokens"; "Across all models, we see significantly higher performance on focused prompts compared to full prompts." | same (extract) |
| NoLiMa, 2025: when the question shares no words with the fact | "questions and needles have minimal lexical overlap"; "We evaluate 13 popular LLMs that claim to support contexts of at least 128K tokens."; "At 32K, for instance, 11 models drop below 50% of their strong short-length baselines."; GPT-4o "from an almost-perfect baseline of 99.3% to 69.7%" | https://arxiv.org/abs/2502.05167 , Modarressi and six co-authors, v1 7 Feb 2025, v3 9 Jul 2025, "Accepted at ICML 2025" (extract) |
| Zhang et al., May 2026: position still matters for some current models, on a reasoning task | "Models can drop sharply when the target task moves from end to middle"; "MiMo-v2-Flash drops 88pp at 64K under with_solutions filler (middle accuracy 8%)."; "at 64K, three of four stay within +/-6pp of end-position accuracy" (the four newer releases); "We evaluate three context tiers: 8K, 32K, and 64K tokens."; "evaluate nine LLMs on GSM8K and ARC-Challenge"; a copy of the task at the end "brings middle accuracy within +/-4pp of end baseline across all nine models"; "We audit 11 long-context benchmarks and find none jointly controls task position"; limitation: "most 64K cells use a single seed." | https://arxiv.org/abs/2605.23170 , "Positional Failures in Long-Context LLMs: A Blind Spot in Reasoning Benchmarks", Chuyifei Zhang, Hongyu Cui, Xiaowen Huang, Jitao Sang, 22 May 2026, v1 only, a preprint (extract). Models: Qwen 2.5-7B-Instruct, MiMo-v2-Flash, GLM-4.7-FlashX, DeepSeek-V3.2, Kimi k2.5, and the newer DeepSeek-V4-Pro, MiMo-V2.5-Pro, Kimi-K2.6, GLM-5.1. No Claude, GPT or Gemini model |
| ATLAS, May 2026: rankings change between 128K and 1M | "Gemini-3.1-Pro-Preview leads at 128K"; "Claude-Opus-4.6 leads at 1M"; "7 models move by at least two ranks" between the 8K-128K and 8K-1M scores; 26 models; "6,438 instances" | https://arxiv.org/abs/2605.28079 , "ATLAS: All-round Testing of Long-context Abilities across Scales", Huang and 17 co-authors (the extract listed 18 names), 27 May 2026, v1, "Preprint" (extract) |
| Anthropic names the general effect | "A larger context window allows the model to handle more complex and lengthy prompts, but more context isn't automatically better. As token count grows, accuracy and recall degrade, a phenomenon known as *context rot*. This makes curating what's in context just as important as how much space is available." | https://platform.claude.com/docs/en/build-with-claude/context-windows (read in full) |
| Anthropic's engineering post | "the smallest possible set of high-signal tokens that maximize the likelihood of some desired outcome"; dated September 29, 2025 | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents (extract). Linked as a resource and as the pointer to module 10 only |

### Vendor advice on laying out a long prompt

| Claim | Quote | Source |
|---|---|---|
| Anthropic: when it applies | "When working with large documents or data-rich inputs (20k+ tokens), structure your prompt carefully to get the best results:" | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices , "Long context prompting" (read in full) |
| Anthropic: documents first, question last | "**Put long-form data at the top:** Place your long documents and inputs near the top of your prompt, above your query, instructions, and examples. This improves performance across all models." Note: "Queries at the end can improve response quality by up to 30 percent in tests, especially with complex, multidocument inputs." | same |
| Anthropic: tags | "**Structure document content and metadata with XML tags:** When using multiple documents, wrap each document in `<document>` tags with `<document_content>` and `<source>` (and other metadata) subtags for clarity." The example uses `<documents>`, `<document index="1">`, `<source>`, `<document_content>` | same |
| Anthropic: quotes first | "**Ground responses in quotes:** For long document tasks, ask Claude to quote relevant parts of the documents first before carrying out its task. This helps Claude focus on the relevant content and ignore the rest of the document." Example instruction: "Find quotes from the patient records and appointment history that are relevant to diagnosing the patient's reported symptoms. Place these in <quotes> tags. Then, based on these quotes, list all information…" | same |
| Google: question last | "the model's performance will be better if you put your query / question at the end of the prompt" | https://aistudio.google.com/docs/long-context , FAQ (extract; a fragment of the sentence) |
| Google: one needle is not many | "These tests consider the most basic setup, where you have a single needle you are looking for."; with several, "the model does not perform with the same accuracy"; "You can get ~99% on a single query, but you have to pay the input token cost every time you send that query." | same, "Long context limitations" (extract; fragments) |
| OpenAI, current guide: context near the end | Additional context "is usually best positioned near the end of your prompt" (the extract cut the sentence here) | https://developers.openai.com/api/docs/guides/prompt-engineering (extract) |
| OpenAI, current guide: tags and caching order | "XML tags can help delineate where one piece of content (like a supporting document used for reference) begins and ends."; "XML attributes can also be used to define metadata about content in the prompt that can be referenced by your instructions."; "Put examples and reference material you reuse before the user's changing input." "This keeps the shared prefix eligible for prompt caching." | same (extract) |
| OpenAI, April 2025, for GPT-4.1: instructions on both sides, or above | "If you have long context in your prompt, ideally place your instructions at both the beginning and end of the provided context"; "If you'd prefer to only have your instructions once, then above the provided context works better than below."; "long context performance can degrade as more items are required to be retrieved"; "XML performed well in our long context testing."; "JSON performed particularly poorly." | https://developers.openai.com/cookbook/examples/gpt4-1_prompting_guide , "GPT-4.1 Prompting Guide", 2025-04-14, shown as an archived recipe (extract). The lesson presents it as advice for one 2025 model, and as a place where two vendors' advice differed |
| OpenAI's GPT-6.3 guide says nothing on this | Our reading: the extract found no sentence on long context, documents or instruction placement | https://developers.openai.com/api/docs/guides/latest-model/gpt-6.3-astra (extract) |
| Anthropic, December 2023: one sentence, 27% to 98% | The added text is "Here is the most relevant sentence in the context:"; it did "raise Claude 2.1's score from 27% to 98% on the original evaluation."; "Claude 2.1 is much more reluctant to answer when a sentence seems out of place in a longer context."; "200K token context window" | https://claude.com/blog/claude-2-1-prompting (the address https://www.anthropic.com/news/claude-2-1-prompting redirects there), "Long context prompting for Claude 2.1", December 6, 2023 (extract). A result on one 2023 model and one test. The technique was a prefill, and the lesson describes it as history |
| Prefill is gone on current Claude models | "Starting with Claude 4.6 models and Claude Mythos Preview, prefilled responses (providing a partial assistant message for Claude to continue from) on the last assistant turn are no longer supported." | Anthropic prompting best practices, "Migrating away from prefilled responses" (read in full) |
| OpenAI on needle tests for GPT-4.1 | "We observe very good performance on needle-in-a-haystack evaluations up to our full 1M token context" | GPT-4.1 Prompting Guide (extract) |
| Claude windows, by model | Models overview table: Claude Fable 5.2, Opus 5.6, Sonnet 5.6 and Haiku 5.5 each "1M tokens" context window, "128K tokens" max output | https://platform.claude.com/docs/en/about-claude/models/overview (read in full) |
| The paper's baselines | "We experiment with input contexts containing 10, 20, and 30 total documents."; Table 1, closed-book and oracle accuracy: GPT-3.5-Turbo 56.1% and 88.3%. The 88.3% was read from the table as `pdftotext` laid it out (third model row, second column): a checker should confirm it in the PDF | Liu et al., Section 2.3 and Table 1 |

### Citations: quoting done by the API

| Claim | Quote | Source |
|---|---|---|
| What it is | "Claude can provide detailed citations when answering questions about documents, helping you track and verify the sources behind each response." "All active models support citations." | https://platform.claude.com/docs/en/build-with-claude/citations (read in full) |
| Why it beats asking in the prompt | "**Better citation reliability:** Because the API parses citations into the response formats described in the following sections and extracts `cited_text` directly, citations are guaranteed to contain valid pointers to the provided documents." "**Improved citation quality:** In Anthropic's evaluations, the citations feature is significantly more likely to cite the most relevant quotes from documents than purely prompt-based approaches." | same, "Comparison with prompt-based approaches" |
| Cost | "If your prompt-based approach asks Claude to output direct quotes, you might see cost savings because `cited_text` does not count toward your output tokens." | same |
| It cannot be combined with structured outputs | "Citations cannot be used together with structured outputs." … "the API returns a 400 error." | same |
| The shape of one citation | `"type": "char_location"`, `"cited_text": "The grass is green. "`, with `document_index`, `start_char_index`, `end_char_index` | same, example response |

### Limits and prices (the dated boxes)

| Claim | Quote | Source |
|---|---|---|
| Claude: 1M window on most models | "Most Claude models have a 1M-token context window." | https://platform.claude.com/docs/en/build-with-claude/context-windows |
| Claude: no price step, except Haiku 5.5 | "Claude 4.6 and later models (except Claude Haiku 5.5) and Claude Mythos Preview include the full 1M token context window at standard pricing. (A 900k-token request is billed at the same per-token rate as a 9k-token request.)" | https://platform.claude.com/docs/en/about-claude/pricing , "Long context pricing" (read in full) |
| Haiku 5.5: step at 100,000 | "Claude Haiku 5.5 (for prompts up to 100,000 tokens) \| $0.10 / MTok … \| $0.50 / MTok"; "Claude Haiku 5.5 (for prompts over 100,000 tokens) \| $0.50 / MTok … \| $2.50 / MTok"; "A request's prompt length counts all of its input tokens, including cache reads and cache writes. Each request is priced on its own: a request over the threshold pays the higher prices even when part of its prompt is a cache hit" | same |
| Claude: too long is an error | "If the input alone already exceeds the model's context window, the API returns a 400 `invalid_request_error` ("prompt is too long") on every model." | context-windows page |
| GPT-6 Luna: window, prices, step at 272K | "1,050,000 context window"; "128,000 max output tokens"; Input $0.1, cached input $0.01, output $0.5 per 1M; "Prompts with more than 272K input tokens are priced at 2x input and cache rates and 1.5x output for the full request." | https://developers.openai.com/api/docs/models/gpt-6-luna (extract) |
| GPT-6.3 Astra: the same step | Context window 1,050,000; input $8, output $40; "Above 272,000 input tokens, long-context rates apply to the entire request."; then input $16, output $60 | https://developers.openai.com/api/docs/models/gpt-6.3-astra (extract) |
| Gemini: one model on the price page has a step at 200k | Gemini 3.1 Pro Preview: "$2.00, prompts <= 200k tokens    $4.00, prompts > 200k tokens"; Gemini Carbon (`gemini-4-carbon`): input $4.00, output $20.00, no split shown | https://aistudio.google.com/docs/pricing (extract, and it read only the first 100,000 characters of the page). The address ai.google.dev/gemini-api/docs/pricing redirects there |
| Gemini window | "Many Gemini models come with large context windows of 1 million or more tokens." | https://aistudio.google.com/docs/long-context (extract) |
| Cost arithmetic in the lesson | Ours. 150,000 tokens on Haiku 5.5: 150,000 × $0.50 ÷ 1,000,000 = $0.075 a request, against 100,000 × $0.10 ÷ 1,000,000 = $0.01. So 50% more tokens cost 7.5 times as much | computed |

### The model

| Claim | Quote | Source |
|---|---|---|
| SmolLM2-135M-Instruct allows 8,192 positions | `"max_position_embeddings": 8192`, `"num_hidden_layers": 30`, `"hidden_size": 576`, `"vocab_size": 49152` | https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct/raw/main/config.json (extract of a JSON file) |
| The pinned files | Revision `12fd25f77366fa6b3b4b768ec3050bf629380bac`, file `onnx/model_q4f16.onnx`, as in `js/versions.js` | the repository |

### In the wild

| Card | Checked on the page, in the browser | Source |
|---|---|---|
| `endex-citations-not-prompts` | Title "Introducing Citations on the Anthropic API"; "Date June 23, 2025"; "Previously, developers relied on complex prompts that instruct Claude to include source information, often resulting in inconsistent performance and significant time investment in prompt engineering and testing."; "Endex uses Claude to power an Autonomous Agent for financial firms."; "With Anthropic's Citations, we reduced source hallucinations and formatting issues from 10% to 0% and saw a 20% increase in references per response. This removed the need for elaborate prompt engineering around references"; Thomson Reuters: "it needs to cite its work. We first built this ourselves, but it was really hard to build and maintain."; "Our internal evaluations show that Claude's built-in citation capabilities outperform most custom implementations, increasing recall accuracy by up to 15%." | https://claude.com/resources/articles/introducing-citations-api (the address https://claude.com/blog/introducing-citations-api lands there). This is a vendor's announcement with customer quotes, and the card says so |

## How the recording was made

- Model `HuggingFaceTB/SmolLM2-135M-Instruct`, revision `12fd25f77366fa6b3b4b768ec3050bf629380bac`, file `onnx/model_q4f16.onnx` (the site's `chat` model, under 200 MB, so no lock was needed). Transformers.js 4.3.2, WebGPU, Chrome 152 on a desktop Mac, 25 December 2026, about 18:10 to 18:40 local time.
- One user message per request, the model's chat template with its default system prompt, greedy decoding, at most 24 new tokens (64 for the `quotes` layout).
- 792 requests, each made once. 36 were repeated at the end of the session (plain at five places, qfirst and quotes at two, for four questions) and all 36 gave the same text.
- The harness (`harness.js`), the raw download (`runs-final-copy.json`), the scorer (`score.py`), the checker (`verify.py`) and the pre-registration (`prereg.md`) are in the author's scratch folder `author-long-documents`.
- `code/_lib/long_runs.py` holds 720 of the 792 replies. The 72 left out are the 10-note runs. The replies were typed into that file with the Write and Edit tools and then compared with the download by script: 720 checked, 0 mismatches.

**Written down before the first run** (`prereg.md`): the 24 notes and questions, the five layouts word for word, the positions, the scoring rule `has`, the two baselines, and the rule "whatever the curve looks like is the result". Also an expectation: from Liu et al.'s Llama-2 7B result, right answers mostly in last place. The result was the opposite. Nothing was changed after any result was seen: no wording, no question, no scoring rule. So no held-out split was needed, and the lesson says that all runs are shown. One amendment was made before any run: the order of the other notes is an arithmetic rule and not a random shuffle.

**Two things added after seeing results**, both analysis and not new runs: `source_of` (which note a reply shares the most runs of three words with), and the counts of replies that start with a document tag. The lesson presents both as ways of reading the failures.

### The second recording: SmolLM2-1.7B-Instruct on GitHub runners

Added after the first draft, at the orchestrator's request, because "tags and quote-first made it worse" on one 135M model would mislead.

- Model `HuggingFaceTB/SmolLM2-1.7B-Instruct`, revision `31b70e2e869a7173562077fd711b654946d38674`, `q4f16`, `tools/record.mjs`, `@huggingface/transformers 4.3.2`, greedy, 25 December 2026. The same 720 prompts (built by `recorded_prompt`), the same limits (24 new tokens, 64 for quotes).
- Four jobs, `recordings/prompting-long-documents-a.json` to `-d.json`, and three kinds of processor (each file's `machine` field): a (closed, oracle, plain-20, plain-5) Intel Xeon 6973P-C; b (qfirst-20, both-20) and c (tagged-20) AMD EPYC 9V45; d (quotes-20) AMD EPYC 9V74. All 4 threads. So even the larger model's own layouts were not all run on one machine. The lesson says so in three places and ranks none of them.
- Written before any reply existed (Amendment 2 in `prereg.md`): nothing tuned for this model; 3 or fewer of 24 and 6 or fewer of 120 is "no difference"; and which sentence of the lesson each outcome would change.
- The replies were typed into `long_runs.py` as `_RAW_17` and compared with the runner files by script: 720 checked, 0 mismatches.

**Results** (right of 24 at places 1, 5, 10, 15, 20, then of 120): plain 23, 24, 24, 23, 23 (117); qfirst 23, 24, 23, 22, 22 (114); both 24, 24, 24, 23, 24 (119); tagged 24 at every place (120); quotes 23 at every place (115). plain-5: 24, 24, 24. closed 0, oracle 23. Replies copied from the first note when it is not the right one: 0 or 1 at every place.

**Quote-first on 1.7B**: 37 of 120 replies hold a quote tag; 18 quotes are found in the notes by `find_quote`, 16 of them from the note with the answer and 2 from another note; 19 are not found (reworded, or under 20 characters such as "sev-bridge"); 83 replies have no tag. 7 replies start with a document tag. The reply to `logs` at place 10 quotes the status-page note correctly and answers "Customers can follow outages on a public status page for 35 days.": scored right by `has`, and false.

**Replies cut by the token limit** (`ended: false`): 16, listed in `CUT_17`: 5 closed, 4 qfirst, 7 quotes. No rule for them was fixed before the run, and the lesson says so and gives both counts: qfirst 114 of 120 with them and 110 of 116 without; quotes 115 of 120 and 112 of 113.

**What changed against the draft, by the rules in Amendment 2**

| Draft said | Result | Lesson now says |
|---|---|---|
| Tags and quote-first "did harm" (one model) | tagged 120 and quotes 115 against plain 117: within 6 | The harm was a property of the smallest model, not of the advice. Both tables shown |
| "0 of 120 replies hold a quote" | 37 tags, 18 real, 16 from the right note | Step 3 reports both models and shows a real quote from the wrong note |
| Repeating the question "more than doubled the score" | both 119 against plain 117 | True for the small model only; no difference on the larger one |
| "length was not the cause here" | plain-5 24, 24, 24; plain-20 23 to 24 | Unchanged for the small model; the larger one has no failure at either length |
| The curve is a slope | flat | "a slope and a flat line"; Predict stays about the small model and names the larger one's 23 |
| One model | two | Opening box, tables, note, exam, script |

Most of the larger model's "wrong" answers are the scoring rule: "Thursdays" for Thursday and "Amber Vault" for amber-vault. The rule was not changed.

## Numbers and outputs quoted in the prose

All computed from `code/_lib/long_runs.py`. `code/8-building/prompting-long-documents.py` asserts the main ones and was run once from a terminal ("All checks passed").

| Where | Number or output |
|---|---|
| Opening box | 720 replies in the page; 20 notes are 820 to 856 tokens by the model's tokenizer with the chat template, mean 839 ("about 840"); 5 notes are 244 to 283, mean 261 ("about 260") |
| Predict, The idea, note | plain-20 right of 24 at places 1, 5, 10, 15, 20: 15, 10, 4, 3, 1. 15 ÷ 24 = 62.5% |
| Step 2 (Stage 3: no longer in Predict or The idea, so that step 2 and the flow's second question are a discovery) | Replies copied from the first note (`source_of == 1`), plain-20: 17, 7, 10, 15, 19 ("7 to 19 at every place"). At place 1 the first note is the right one. Copied from the right note: 17, 7, 2, 2, 1 |
| The idea (prose), and the table now in Go deeper, "Every layout" | Right of 120: plain 33, qfirst 49, both 75, tagged 23, quotes 12 |
| Catch-up `token` (added in Stage 3) | The plain 20-note prompt for `wifi` at place 1 is 637 words (`len(prompt.split())`); 820 to 856 tokens for that layout, from `TOKENS_IN` |
| Catch-up | The model accepts 8,192 positions; the longest prompt is 1,629 tokens ("about 1,600") |
| Step 1 check | With `answer in reply` instead of `has`: 15, 9, 4, 3, 1 (one reply says "Sev-Bridge") |
| Step 2 output | First line printed: the reply to `wifi` at place 20, "The notes from the team handbook are:" then the start of the password-reset note, which is the first note of that prompt |
| Step 3 output | `admin`, `None`, "small model: 0 of 120 replies hold a quote tag, and 0 of those quotes are really in the notes", "larger model: 37 of 120 … 18 …", then the small model's reply to `admin` at place 1 in the quotes layout (`<document index="21">`, `<source>handbook/on-call.md</source>`, the admin note's three sentences), then the larger model's reply to `logs` at place 10 |
| Go deeper, quote first (Stage 3) | Larger model: 83 replies without a quote tag, of which 76 answer directly and 7 begin with `<document`; of the 19 quotes not found, 7 are under 20 characters and 12 are reworded |
| Break it 1 | plain-5: 15, 6, 4 right; copied from the first note 17, 15, 16 |
| Break it 2 (Stage 3: the prediction is now the count of replies copied from the first note, answer 1) | Right: qfirst 15, 10, 9, 6, 9; both 19, 15, 13, 13, 15. Copied from the first note: qfirst 13, 1, 2, 1, 2; both 13, 0, 0, 0, 1. Replies of qfirst that begin with "Question": 5, 8, 7, 6, 8. Printed: the reply to `vpn` at place 20 in qfirst, which repeats the top of the prompt |
| Optional cell, no key | Stand-in: "answered by: stand-in (rules, not a neural network)", 0 of 3 at every place |
| Go deeper, layouts | tagged 6, 5, 4, 5, 3; quotes 6, 1, 1, 1, 3. Start with `<document index=`: tagged 84 of 120, quotes 120 of 120. Contain `index="21"`: 80 and 116. Printed reply: `handbook/vpn-certificate.md`, an invented file name |
| Go deeper, spread | 14, 9, 6, 3, 5 for plain, qfirst, both, tagged, quotes |
| Go deeper, baselines | closed 0 of 24, oracle 20 of 24. Tokens: tagged 1,569 to 1,608 (mean 1,587, "about 1,590"). Stage 3: the oracle is a reference point, not a ceiling. Its four misses (`oncall`, `logs`, `reviews`, `cdn`) are each right in some 20-note prompt (`cdn` at all five places of both-20). The best single cell of any 20-note layout is 19 (both-20, place 1). `tag_block` adds five lines of tags to a note |
| Go deeper, why place matters (Stage 3) | plain-20 replies that begin "The notes from the team handbook": 8, 8, 9, 8, 10 of 24 |
| Go deeper, how sure | Right at all five places: plain 1 question (`payments`), both 11. The 10-note run, not in the page's data: 17, 2, 1 at places 1, 5, 10 |
| Go deeper, cost | 100,000 tokens: $0.01. 100,001: $0.0500005. 150,000 with 1,000 out: $0.0775 |
| Go deeper, production | Invented file names in replies, for example `handbook/log-on.md` |

## What's new candidate

For the orchestrator to add after the claim check, if wanted:

- date 2026-05-22 · "Position still matters for some 2026 models, on a reasoning task" · what: a preprint moved a reasoning problem between the middle and the end of 8K to 64K tokens of filler on nine models; with one kind of filler, one model fell 88 points and three of four newer releases stayed within 6 points at 64K; with another, all four newer releases fell by 16 to 56 points; a second copy of the task at the end closed the gap in the 8K runs · why: "lost in the middle" is neither over nor universal, so test your own model · solidity: Single paper · lessons: 8-building/prompting-long-documents · source: https://arxiv.org/abs/2605.23170

## Could not confirm

- **Anything about Claude, GPT or Gemini on this test.** No key was used. The optional cell was run with the stand-in only.
- **That the recording reproduces elsewhere.** One machine, one browser, WebGPU, the q4f16 file. Another backend can change a reply.
- **Why the model copies the first note.** The three explanations in "Why would place matter at all?" are marked inferred, and the lesson says the third was not tested.
- **The length of the sequences SmolLM2-135M was trained on.** Only `max_position_embeddings: 8192` from its configuration file was seen. The lesson says the model "accepts 8,192 tokens" and nothing about training length.
- **Every page marked "(extract)" above.** The words were returned by a fetch tool that summarises. The Google long-context quotations are fragments of sentences. The Google pricing extract covered only the first 100,000 characters of the page, so "one model on the price page has a step" may be incomplete: the lesson names only Gemini 3.1 Pro Preview and makes no claim about the others.
- **The date of Anthropic's Citations announcement.** The page shows "June 23, 2025" and a line "Update: Now available in Amazon Bedrock. (June 30, 2025)". The page also says Citations was launched for Claude 3.5 models, which suggests an earlier first publication. The card uses the date shown.
- **Anthropic's "up to 30 percent"** has no test description on the page. The lesson says so and tags it not public.
- **GPT-3.5-Turbo's oracle score of 88.3%**: see the note in the table above.
- **No Karpathy video chapter** matches this lesson, so none is linked.
- **In the wild**: one card only. A law firm's report comparing retrieval with whole-document prompting for contract review was found by search and could not be opened (the file is larger than the fetch tool accepts), so it is not used.

## Widget and flow spec

File: `widgets/prompting-long-documents.js`. It defines the element `<position-lab>` and registers the flow `moving-note`. No model is loaded. Everything shown is the recording and must be labelled so.

### Data

Copy from `code/_lib/long_runs.py`, keeping every string identical: `NOTES`, `STEPS`, `END`, `LAYOUTS`, `POSITIONS`, `TOKENS_IN` and `_RAW` (expand `"="` to the reply before it, as `_expand` does). Re-implement in JavaScript, exactly:

- `others(qid)`: `i` = index of qid in the 24 ids, `step = STEPS[i % 8]`, the ids at `(i + k * step) % 24` for k = 1 to 23.
- `pick(qid, k, position)`: the first `k - 1` of `others`, with qid inserted at index `position - 1`.
- `recordedPrompt(layout, qid, k, position)`: as `recorded_prompt`.
- `has(answer, reply)`: `new RegExp('(?<![0-9A-Za-z:])' + escaped answer + '(?![0-9A-Za-z:])', 'i')`.
- `words(text)`: all matches of `[a-z0-9:-]+` in the lower-cased text. `shared(a, b)`: the number of distinct runs of three words in a row that both have. `sourceOf(reply, ids)`: the 1-based place of the note with the most shared runs, needing at least 2, earliest on a tie, else null.

### `<position-lab id="lab">`

- A header line, always visible: "Recording: SmolLM2-135M-Instruct, run in a browser on 25 December 2026, greedy, at most 24 new tokens. Not Claude or GPT. 20 notes are about 840 tokens."
- **Question**: a select of the 24 ids, default `wifi`. Under it the question text and the expected answer.
- **Layout**: five buttons with these labels and keys: "notes, then question" (`plain-20`, default), "question, then notes" (`qfirst-20`), "question, notes, question again" (`both-20`), "tags" (`tagged-20`), "tags + quote first" (`quotes-20`). A sixth, quieter control "5 notes" switches to `plain-5`, whose places are 1, 3, 5.
- **Place**: five buttons, 1, 5, 10, 15, 20 (or 1, 3, 5). Default 1. Left and right arrow keys move between them.
- **The stack**: the prompt drawn as its parts in order, top to bottom: a slim bar for each note, numbered, with the note that holds the answer in the accent colour, and a bar for the question wherever the layout puts it (after, before, or both). Clicking a bar opens that note's text (and, in the tagged layouts, its source line). The first tokens count for the prompt is shown as "about N tokens" from `TOKENS_IN` (the range, as "820 to 856").
- **The reply**, as recorded, in monospace, with line breaks kept. A mark: right or wrong by `has`. Under it one line from `sourceOf`: "copied from note 1" with a thin line drawn from the reply to that bar in the stack, or "copied from the note with the answer", or "not copied from any note".
- **The row of counts**: for the chosen layout, five (or three) numbers, right of 24 at each place, as small bars with the number written on them, and the total "33 of 120". The chosen place is marked.
- `value`: the question id. Fires `input` (bubbling) on any change. The first click or key press counts as play.
- Narrow (under 560 px): controls wrap, the stack stays one column, the row of counts stays one row.

Numbers to verify: plain-20 15, 10, 4, 3, 1 (33); qfirst-20 15, 10, 9, 6, 9 (49); both-20 19, 15, 13, 13, 15 (75); tagged-20 6, 5, 4, 5, 3 (23); quotes-20 6, 1, 1, 1, 3 (12); plain-5 15, 6, 4. For `wifi` in plain-20: right at places 1 and 5, wrong at 10, 15, 20; source at 1 is note 1 (the answer), at 5 none, at 10, 15 and 20 note 1, which is the password-reset note. For `wifi` in both-20: right at all five, source is the note with the answer each time. For `wifi` in quotes-20 at place 1: wrong, the reply starts `<document index="21">` with the source `handbook/refunds.md`.

### Flow `moving-note`

Input: the question id from `#lab` (default `wifi`). Unknown id: throw `new Error('Pick one of the 24 questions in the box above.')`. Layout is always `plain-20`.

Drawing: the stack of 20 slim bars on one side (top to bottom when narrow), the question bar under them, the reply in a box, and a line from the reply to the bar it was copied from. Stable ids: `note-<n>`, `gold`, `question`, `reply`, `link`, `count`. The gold bar moves between steps (give it `data-id="gold"`).

Steps:

1. Caption "Twenty notes, then the question. The note with the answer is 1st." Stack only. `data`: the question and the answer note's text.
2. Caption "The reply." Reply, mark, source line. `data`: `{reply, right, source}`.
3. Caption "The note moves to 5th place. Nothing else changes." Gold bar moves; reply, mark, source.
4. **Ask before drawing**: "Now the note is 10th. Of the 24 questions, 15 were right at place 1 and 10 at place 5. How many at place 10?" kind number, accept 4, reveal "4 of 24." Then draw place 10 with this question's reply.
5. Place 15. Caption "15th place." `why`: "3 of 24 right at this place."
6. **Ask before drawing**: "Last place: the note is directly above the question. Which note will most replies be copied from?" choices: "the 1st note", "the 20th note, with the answer", "the 10th note", "no note"; accept "the 1st note"; reveal "The 1st. 19 of the 24 replies at this place were copied from it, and 1 of 24 was right." Then draw place 20.
7. Caption "Five places, one question." A small chart of the five counts 15, 10, 4, 3, 1, with this question's five marks under it.

Never put a later step's reply or count in an earlier step's `data`.

## Notes for later stages

- **Stage 3 (walk-through, part A) changed these, and the notes below are older.** The flow now comes before the box in Play, so that its two questions are real ones; the box starts scoring earlier (`rootMargin` 1600px) and the flow's waiting line says "the box below". Predict no longer gives away the 19 replies copied from the first note, and The idea no longer shows that row. Break it 2 predicts the count of replies copied from the first note (1), not the count of right answers (15), which Play shows. The five-layout table moved from The idea to Go deeper, and The idea has a new choice question, `i-rank`. The right-note-alone baseline is described as a reference point, not a ceiling. `has` and `reply` in `long_runs.py` raise plain messages for the likely slips; no recorded reply changed. Core, counted by script with tables and questions and without code, hints or catch-up cards: 1,722 words from Predict to Break it, 1,943 with the opening section (the draft was 1,828 and 2,141 by the same count). Still three checked cells and two experiments. Estimate: 18 to 19 minutes, not timed in the page. Details: `8-building--prompting-long-documents--walkthrough.md`.
- **Orchestrator: one rule was broken.** One batch of nine small text replacements in the lesson file was made with a short Python script instead of the Edit tool (token counts "850" to "840", one check example, one table row, two wordings). Everything else in the project was written with Write and Edit, and shared JSON only through `tools/add.py`. The file was checked afterwards by running every cell.
- **Orchestrator: what the page still cannot show.** Neither model shows a long-context failure. The small one fails at 5 notes and the larger one passes at 20. The lesson says this in its opening box. A prompt long enough to trouble the 1.7B model (its window is 8,192 tokens) was not tried.
- **Builder: the widget needs both recordings.** `<position-lab>` gets a model switch, "135M" (default) and "1.7B", which swaps `RUNS` for `RUNS_17` everywhere: reply, mark, source line and the row of counts. The header line names the model and machine shown: for 1.7B, "Recording: SmolLM2-1.7B-Instruct, GitHub test machines (CPU), 25 December 2026, greedy. Not Claude or GPT. A different machine from the 135M recording." Copy `_RAW_17` and `CUT_17` too, and mark a reply in `CUT_17` as "cut by the token limit". Numbers to verify for 1.7B: plain-20 23, 24, 24, 23, 23 (117); qfirst-20 23, 24, 23, 22, 22 (114); both-20 24, 24, 24, 23, 24 (119); tagged-20 24 each (120); quotes-20 23 each (115); plain-5 24, 24, 24. For `wifi` in plain-20 on 1.7B: right at all five places; the reply at place 20 is "Bluefinch". The flow `moving-note` stays on the 135M recording and adds one last step: caption "The same five prompts on the model twelve times larger", the five counts 23, 24, 24, 23, 23 beside 15, 10, 4, 3, 1, with `why` "A different machine. Only the size of this gap means anything."
- **Builder.** The widget is a viewer of a recording, so it needs no model code. The lesson's Play section tells the reader to move the note for `wifi`, to guess the count at place 20 for "question, notes, question again" (15), and to read the quote-first reply. A shared file was added: `code/_lib/long_runs.py`, loaded with `uses="long_runs"`. It defines working versions of `place`, `recall`, `source_of` and `find_quote`, which the reader redefines. All 12 cells were run from a terminal in the page's order (libraries, code, check): solutions pass, starters fail with `NameError: name '____' is not defined` (the Code along intro says what that means), and 32 likely wrong answers each hit a message. None was run in the browser: please run them there. `long_runs.py` keeps its loop inside a function on purpose: a loop variable named `_key` at the top level overwrote a function of that name in `llm.py` and broke `chat()` in the optional cell.
- **Builder, cell ids.** Core: `s1-recall`, `s2-source`, `s3-quote`, `b1-cell`, `b2-cell`. In real models: `m1-real` (`llm`, no check). Go deeper: `d1-layouts`, `d2-spread`, `d3-baselines`, `d0-place`, `d4-docs`, `d5-cost`.
- **Walk-through, after the second recording.** The core grew: counted with tables and questions and without hints it is now about 1,950 words (tables with two models account for some of that), three checked cells and two experiments. That is at the 20-minute limit, not under it. The first cuts, if it runs over in the browser: the paragraph on the 2023 paper in The idea, down to two sentences, and the larger model's lines in the two Break it explanations, which Go deeper repeats. The sentence below is the earlier count.
- **Walk-through.** Counted with tables, hints and questions, the first draft's core was about 1,760 words, three checked cells and two experiments. `place` was moved out of the core to get there. If it still runs long, the first cut is the paragraph on the 2023 paper in The idea, down to two sentences. The Predict answer relies on the reader not having seen the counts; Play comes after it.
- **Claim check.** Weakest points: the pages seen only as extracts (listed at the top); the 88.3%; the sentence "Two vendors say question last. A third, for one of its 2025 models, said both ends" (OpenAI's current guide, as extracted, says context is "usually best positioned near the end of your prompt", which is closer to the other two; the lesson quotes only the 2025 guide for OpenAI in the table); and "the paper did find that longer inputs made things worse", which was removed from the core but a similar clause remains in the bugs table only as a possibility.
- **Exam.** Question 9 is the one the lesson cannot answer. Question 12 is the cumulative trace. Question 4 is about `place`, which is now a Go deeper exercise; the check messages there hold the answer. Question 2 asks the learner to apply recall and spread to new numbers.
- **Added through `tools/add.py`:** one wild card (`endex-citations-not-prompts`), seven glossary entries (`position-test`, `lost-in-the-middle`, `position-bias`, `needle-in-a-haystack`, `distractor`, `quote-first`, `citations`), five new resources, and this lesson's id on seven existing resources.

