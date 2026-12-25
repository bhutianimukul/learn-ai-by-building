# Reviews of the plan

Three readings of `PLAN.md` on 2026-12-25, each as a different person, plus the coverage check against the course outlines in `research/course-outlines.md`. Every finding below was applied to the plan unless it says otherwise.

## 1. As a beginner who writes software but knows no ML

| Finding | Change |
|---|---|
| The stated goal is "follow any AI conversation", but no lesson practised reading the way people actually talk: release posts full of parameter counts, context lengths, benchmark names and quantization labels. | Added `0-start/follow-an-ai-conversation`: decode one real announcement line by line. |
| Module 11 uses confidence intervals and standard errors before module 1 teaches probability, because the reading order is job-first. A catch-up card is too small for this. | Added `11-evals/just-enough-statistics` directly before the first statistics lesson. |
| Module 8 asks for an API key in its first lesson. A beginner may not have one, or may fear the bill. | `first-api-call` must open with: the no-key path (local model), how to make a key with a spending limit, and the cost of the whole module in rupees and dollars. Recorded as a lesson requirement, not a new lesson. |
| Module 9 uses k-means (IVF), dot products and cosine before module 1. | Covered by catch-up cards `dot-product`, `cosine-similarity`, `k-means`; each lesson lists them in `needs`. |
| Thirty-seven lessons of module 1 sit between the reader and a language model if read in numeric order. | No change. The reading order is job-first, and module 0 already runs a model and builds an agent on day one. |
| "Tokenization" appears in module 0 (`tokens-and-cost`) and module 2 (`tokenization-bpe`). A beginner could think they are the same lesson. | Kept both. Module 0 uses tokens (count, price). Module 2 builds the tokenizer. Each links to the other in its first paragraph. |

## 2. As a working AI engineer

| Finding | Change |
|---|---|
| Nothing on testing code that calls a model: fakes, record and replay, where a test ends and an eval begins. | Added `8-building/testing-code-that-calls-a-model`. |
| Prompt attacks only appeared in module 12, long after the reader ships their first app in module 8. | Added `8-building/prompt-attacks`. Module 12 keeps the deeper agentic lesson. |
| Model deprecations are a routine production event and had no lesson. | Added `12-production/migrating-to-a-new-model`. |
| Structured output was taught only from the API side. An engineer should know how the constraint works. | Added `7-inference/constrained-decoding`. |
| Embedding models were chosen but never tuned. | Added `9-rag/fine-tuning-embeddings`. |
| Agents: no handoffs between agents, and no "write code instead of calling ten tools". | Added `10-agents/multi-agent-handoffs` and `10-agents/code-as-action`. |
| Evals: no reference metrics, no arenas, and no review interface, which is the tool that makes error analysis happen at all. | Added `11-evals/reference-metrics`, `arenas-and-elo`, `a-review-interface`. |
| Training: no experiment tracking, no resource accounting, no data annotation, no adaptation methods other than LoRA. | Added `5-training/experiment-tracking`, `counting-flops-and-memory`, `data-sources-and-annotation`, `adapters-beyond-lora`, `hosted-fine-tuning`, `the-hugging-face-stack`, `one-model-end-to-end`. |
| Inference: pruning and profiling were missing. | Added `7-inference/pruning-and-sparsity`, `profiling-and-gpu-kernels`. |
| Only decoder-only models were taught. Encoders still run most search, reranking and classification. | Added `3-transformer/encoders-and-bert`, `encoder-decoder-and-beam-search`. |
| Only BPE was taught. | Added `2-language-models/wordpiece-unigram-and-normalisation`. |
| The framework comparison stopped at three SDKs while the field has a dozen. | Added `10-agents/the-framework-landscape` and `13-inside-claude-codex/other-harnesses`. The long tail is listed on the coverage page with a date. |

## 3. As a hiring manager

| Finding | Change |
|---|---|
| The portfolio project is strong, but nothing teaches deciding whether a thing should be built. Senior engineers are hired for that judgement. | Added `8-building/is-this-worth-building`. |
| No practice for the interview loop itself beyond system design. | Added `12-production/the-ai-engineer-interview`: implement from memory, debug a trace, design an eval, defend a design. |
| Nothing on how AI teams work: roles, lifecycle, why projects fail. | Added `12-production/working-on-an-ai-team`. |
| Fairness and safety were absent. A candidate will be asked. | Added `12-production/bias-and-fairness`, `16-frontier/ai-safety-and-alignment`. |
| The portfolio repository must show evidence, not claims. | `project-assistant-in-production` must end with: a design document, eval results with intervals, a cost and latency report, a postmortem and a runbook. Recorded as a lesson requirement. |
| Classic vision is thin for anyone interviewing at a company with a vision product. | Added `14-beyond-text/resnets-detection-segmentation`. |

## 4. Coverage check against the course outlines

The 53-item gap list in `research/course-outlines.md` was mapped as follows. Items not named here were already inside a planned lesson; the coverage page lists each one with its lesson.

- New lessons: all those named above, plus `6-post-training/rlaif-and-constitutions`, `4-architectures/rebuild-a-current-open-model`, `16-frontier/agents-for-maths-and-science`.
- Folded into an existing lesson as a named section: GloVe and negative sampling (`embeddings-from-scratch`, Go deeper); BatchNorm and gradient checking (`batchnorm-and-activations`, `backprop-build-micrograd-2`); DeepSeek Sparse Attention and cross-layer KV sharing (`sliding-window-and-sparse-attention`); semantic chunking (`chunking`); multi-index routing (`query-rewriting`); pipeline orchestration (`keeping-an-index-in-sync`); DSPy and compound systems (`prompt-optimisation`); judge drift (`online-evals-and-ab-tests`); trace clustering (`error-analysis-name-and-count`); transition failure heatmaps (`agent-evals-path-and-tools`); model cascades (`routing-cheap-and-strong`); infrastructure as code (`kubernetes-for-model-servers`); serverless GPU (`queues-serverless-and-always-on`); browser agents (`computer-use`).
- Left out, with the reason on the coverage page: setup videos and tool tours; vendor-specific certification content; course material from 2022 and 2023 that newer practice replaced.

## Result

The plan went from 339 to 374 lessons, and then to 377 when the coverage page showed three course topics with no home (`15-interpretability/probing`, `15-interpretability/comparing-representations`, `5-training/fine-tune-an-encoder`). No topic from the original map was dropped.
