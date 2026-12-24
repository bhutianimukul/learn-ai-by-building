# Course and book outlines: coverage check against the 17-module curriculum

Collected 25 December 2026. Every entry below comes from a page opened on that day (plain fetch, or the T3 browser where a site blocked plain fetch). Nothing is cited from memory. Outlines only: no paid video content was opened.

How to read the access notes:

- **fetch**: page text retrieved directly.
- **browser**: the site returned 403 to a plain fetch, so the public page was opened in the T3 browser and its text read.
- **blocked**: the page could not be opened either way. The entry says what was used instead.

Section 3 at the end holds the gap list.

---

## 1. Sources and their outlines

### 1.1 Chip Huyen, "AI Engineering" (O'Reilly, 2025)

- URL opened: https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md (fetch)
- Edition: first edition ToC as published in the repo. The file carries no date.

| Ch | Title | Sections (sub-sections in brackets) |
|---|---|---|
| 1 | Introduction to Building AI Applications with Foundation Models | The Rise of AI Engineering [LMs to LLMs; LLMs to foundation models; foundation models to AI engineering]. Foundation Model Use Cases [coding; image and video production; writing; education; conversational bots; information aggregation; data organization; workflow automation]. Planning AI Applications [use case evaluation; setting expectations; milestone planning; maintenance]. The AI Engineering Stack [three layers; AI eng vs ML eng; AI eng vs full-stack eng] |
| 2 | Understanding Foundation Models | Training Data [multilingual models; domain-specific models]. Modeling [model architecture; model size]. Post-Training [supervised finetuning; preference finetuning]. Sampling [fundamentals; strategies; test time compute; structured outputs; the probabilistic nature of AI] |
| 3 | Evaluation Methodology | Challenges of Evaluating Foundation Models. Understanding Language Modeling Metrics [entropy; cross entropy; bits-per-character and bits-per-byte; perplexity; perplexity interpretation and use cases]. Exact Evaluation [functional correctness; similarity measurements against reference data; introduction to embedding]. AI as a Judge [why; how; limitations; what models can act as judges]. Ranking Models with Comparative Evaluation [challenges; future] |
| 4 | Evaluate AI Systems | Evaluation Criteria [domain-specific capability; generation capability; instruction-following capability; cost and latency]. Model Selection [workflow; build versus buy; navigate public benchmarks]. Design Your Evaluation Pipeline [evaluate all components; create an evaluation guideline; define evaluation methods and data] |
| 5 | Prompt Engineering | Introduction to Prompting [in-context learning: zero-shot and few-shot; system prompt and user prompt; context length and context efficiency]. Best Practices [clear and explicit instructions; sufficient context; break complex tasks into subtasks; give the model time to think; iterate; evaluate prompt engineering tools; organize and version prompts]. Defensive Prompt Engineering [proprietary prompts and reverse prompt engineering; jailbreaking and prompt injection; information extraction; defenses against prompt attacks] |
| 6 | RAG and Agents | RAG [architecture; retrieval algorithms; retrieval optimization; RAG beyond texts]. Agents [overview; tools; planning; agent failure modes and evaluation]. Memory |
| 7 | Finetuning | Finetuning Overview. When to Finetune [reasons to; reasons not to; finetuning and RAG]. Memory Bottlenecks [backpropagation and trainable parameters; memory math; numerical representations; quantization]. Finetuning Techniques [parameter-efficient finetuning; model merging and multi-task finetuning; finetuning tactics] |
| 8 | Dataset Engineering | Data Curation [quality; coverage; quantity; acquisition and annotation]. Data Augmentation and Synthesis [why; traditional techniques; AI-powered synthesis; model distillation]. Data Processing [inspect; deduplicate; clean and filter; format] |
| 9 | Inference Optimization | Understanding Inference Optimization [overview; inference performance metrics; AI accelerators]. Inference Optimization [model optimization; inference service optimization] |
| 10 | AI Engineering Architecture and User Feedback | Architecture [1 enhance context; 2 put in guardrails; 3 add model router and gateway; 4 reduce latency with caches; 5 add agent patterns; monitoring and observability; AI pipeline orchestration]. User Feedback [extracting conversational feedback; feedback design; feedback limitations] |

### 1.2 Shreya Shankar and Hamel Husain, "Evals for AI Engineers" (O'Reilly, October 2026)

- O'Reilly's own page: **blocked** (https://www.oreilly.com/library/view/evals-for-ai/9798341660717/ returned 403 to fetch and "Access Denied" in the browser).
- ToC taken from: https://cb-india.com/products/evals-for-ai-engineers-systematically-measuring-and-improving-ai-applications (browser). This is the Shroff/O'Reilly Indian reprint, first edition, 2026, 240 pages, ISBN 9789368083085. Its ToC carries page numbers through the index at p. 211.
- Cross-check: https://luma.com/5vibugt3 (fetch) lists the same 12 chapter titles and "Published: October 2026".
- Caveat: a web search snippet of the O'Reilly early-release preview showed an older 10-chapter draft. The 12-chapter list below is the printed one.

| Part | Ch | Title | Sections |
|---|---|---|---|
| I Foundations | 1 | Introduction | What Is Evaluation?; Evaluation Throughout the Lifecycle of an LLM (pretraining, post-training, application); Evaluation in Applications; The Three Gulfs of LLM Application Development (Comprehension, Specification, Generalization); Why LLM Agent Evaluation Is Challenging; The LLM Evaluation Lifecycle (Analyze, Measure, Improve) |
| | 2 | LLMs and Evaluation Basics | Components of LLM Agents (single call, conversations, retrieval, tools, agent loops); Fundamentals of Prompting; Retrieval Fundamentals; Tools and Agents; Evaluation Setups (absolute, comparative) |
| II The Analyze Phase | 3 | Error Analysis | Establishing Terminology; Creating a Starting Dataset of Traces (defining dimensions; generating tuples and queries); Open Coding: Reading and Labeling Traces; Axial Coding: Structuring Failure Modes; Labeling Traces with Structured Failure Modes; Iteration and Refinement; Common Pitfalls |
| | 4 | Collaborative Evaluation Practices | When a Single Expert Is Enough; A Collaborative Annotation Workflow; Measuring Inter-Annotator Agreement (percent agreement, Cohen's kappa, interpreting kappa, Python implementation, other metrics); Facilitating Alignment Sessions; Common Pitfalls (skipping independent annotation, vague rubric, percent agreement only, temporal drift, synthetic-annotator collusion) |
| III The Measure Phase | 5 | Implementing Automated Evaluators | Defining the Right Metrics; Implementing Metrics; Writing LLM-as-Judge Prompts; Data Splits for Designing and Validating LLM-as-Judge; Iterative Prompt Refinement; Estimating True Success Rates with Imperfect Judges (measure judge accuracy, observe raw rate, correct it, bootstrap the uncertainty); Group-wise Metrics |
| | 6 | Evaluating Multi-Turn Conversations | Session Level and Turn Level; Conversational Coherence and Memory; Collecting Traces; Isolating Failures; Operationalizing Session-Level Success; User Simulators for Generating Test Conversations; Stratifying by Conversation Length; Perturbation Testing; Automated Evaluation of Multi-Turn Traces |
| | 7 | Evaluating Retrieval-Augmented Generation | Synthetically Generating Query-Answer Pairs (harder queries, filtering); Metrics for Retrieval Quality (Precision@k, Recall@k, MRR, NDCG@k); Evaluating and Optimizing Chunking Strategies; Evaluating Generation Quality |
| | 8 | Evaluating Tool Use and Complex Agents | The Spectrum of Agency; Evaluating Tool Calls in four stages (tool selection, argument generation, tool execution, output handling); Debugging Multi-Step Traces (traceability, systemic patterns, the Transition Failure Heatmap, investigating hotspots); Handling Complex Input Data (images, long documents, PDFs); Adversarial and Security Evaluation |
| IV Production and Improvement | 9 | Continuous Integration and Deployment for LLM Agents | CI: Building a Safety Net Against Regressions; Common Mistakes with CI; Revisiting Prompts When Models Improve; CD and Online Monitoring (observability, running evaluators in production, guardrails, judge drift); The Continuous Improvement Flywheel |
| | 10 | Interfaces for Human Review | The Case for Custom Review Interfaces; Essential Interface Elements; Case Study: EvalGen; Selecting Traces for Human Review (random, uncertainty, failure-driven sampling); Navigating Trace Groups (clustering, search and similarity); Integrating Human Review into Engineering Workflows; walkthrough from spreadsheet to custom UI; Case Study: DocWrangler |
| | 11 | Data Analysis for Traces | EDA and Clustering to Surface Hypotheses; From Clusters to Confirmed Hypotheses; Semantic Search to Find Related Traces; Using AI Coding Assistants |
| | 12 | Improving LLM Agents | Accuracy Optimization (low effort: prompt refinement; medium: changing how the agent works; high: model-level changes); Cost Optimization (match model size to task, cut token usage, cache-friendly prompts, batching, distillation, model cascades, routing); Choosing an Improvement Strategy |

### 1.3 Maven course "AI Evals For Engineers & PMs" (Husain and Shankar)

- URL opened: https://maven.com/parlance-labs/evals (fetch)
- Cohort shown: 30 January to 27 March 2027. Price $4,500. Rating 4.7 from 1,195 reviews.
- Note: the fetch tool returned lesson titles with paraphrased descriptions.

| Lesson | Title |
|---|---|
| L1 | Building Agents You Can Evaluate (build an agent, add tracing) |
| L2 | Building Agents, Synthetic Data & Scenarios (generate agent traffic before real users exist) |
| L3 | Error Analysis, Finding Failures (read traces, prioritized failure modes) |
| L4 | Error Analysis, Measuring with Evaluators |
| L5 | CI/CD for Agents |
| L6 | Safety & Adversarial Evaluation (attack surfaces, guardrails) |
| L7 | Improving Agents: Accuracy & Joint Optimization (cost versus accuracy) |
| L8 | Improving Agents: Cost |
| Bonus | Evaluating Agent Traces with Quail; Evals Interview Prep |

### 1.4 Stanford CS336, Language Modeling from Scratch

- URL opened: https://cs336.stanford.edu/ (fetch). Latest edition: **Spring 2026** (30 March to 3 June 2026). Previous: https://cs336.stanford.edu/spring2025/ (fetch, used for comparison).

| # | Spring 2026 lecture |
|---|---|
| 1 | Overview, tokenization |
| 2 | PyTorch (einops), resource accounting (FLOPs, memory, arithmetic intensity) |
| 3 | Architectures, hyperparameters |
| 4 | Attention alternatives and mixture of experts |
| 5 | GPUs, TPUs |
| 6 | Kernels, Triton |
| 7, 8 | Parallelism (two lectures) |
| 9, 11 | Scaling laws (two lectures) |
| 10 | Inference |
| 12 | Evaluation |
| 13 | Data (sources, datasets) |
| 14 | Data (filtering, deduplication, mixing, synthetic data) |
| 15 | Mid/post-training (SFT/RLHF) |
| 16 | Post-training: RLVR |
| 17 | Alignment: multimodality |
| 18, 19 | Guest lectures: Daniel Selsam; Dan Fu |

Assignments: 1 Basics; 2 Systems; 3 Scaling; 4 Data; 5 Alignment and Reasoning RL (optional part 2 on safety alignment methods such as DPO).

Changes from Spring 2025: lecture 4 was "Mixture of experts" and is now "Attention alternatives and mixture of experts"; lecture 5 adds TPUs; lectures 16 and 17 were both "Alignment: RL" and are now "RLVR" and "multimodality".

### 1.5 Hugging Face LLM Course

- URLs opened: https://huggingface.co/learn/llm-course/chapter1/1 (fetch, overview only, no date on the page) and https://raw.githubusercontent.com/huggingface/course/main/chapters/en/_toctree.yml (fetch, full outline).

| Ch | Title | Sections |
|---|---|---|
| 0 | Setup | Introduction |
| 1 | Transformer models | NLP and LLMs; Transformers, what can they do?; How do Transformers work?; How Transformers solve tasks; Transformer Architectures; Inference with LLMs; Bias and limitations |
| 2 | Using Transformers | Behind the pipeline; Models; Tokenizers; Handling multiple sequences; Putting it all together; Optimized Inference Deployment |
| 3 | Fine-tuning a pretrained model | Processing the data; Fine-tuning with the Trainer API; A full training loop; Understanding Learning Curves |
| 4 | Sharing models and tokenizers | The Hub; Using pretrained models; Sharing pretrained models; Building a model card |
| 5 | The Datasets library | Dataset not on the Hub; slice and dice; big data; creating your own dataset; Semantic search with FAISS |
| 6 | The Tokenizers library | Training a new tokenizer from an old one; fast tokenizers; Normalization and pre-tokenization; Byte-Pair Encoding; WordPiece; Unigram; Building a tokenizer block by block |
| 7 | Classical NLP tasks | Token classification; Fine-tuning a masked language model; Translation; Summarization; Training a causal language model from scratch; Question answering; Mastering LLMs |
| 8 | How to ask for help | What to do when you get an error; forums; Debugging the training pipeline; How to write a good issue |
| 9 | Building and sharing demos | Gradio: first demo; Interface class; sharing; Hub integrations; advanced Interface features; Blocks |
| 10 | Curate high-quality datasets | Argilla: set up; load; annotate; use the annotated dataset |
| 11 | Fine-tune Large Language Models | Chat Templates; Fine-Tuning with SFTTrainer; LoRA; Evaluation |
| 12 | Build Reasoning Models | Reinforcement Learning on LLMs; The Aha Moment in the DeepSeek R1 Paper; Advanced Understanding of GRPO in DeepSeekMath; Implementing GRPO in TRL; exercise: fine-tune with GRPO; exercise with Unsloth; "Coming soon" |

### 1.6 Hugging Face Agents Course

- URLs opened: https://huggingface.co/learn/agents-course/unit0/introduction (fetch) and https://raw.githubusercontent.com/huggingface/agents-course/main/units/en/_toctree.yml (fetch).

| Unit | Title | Sections |
|---|---|---|
| 0 | Welcome | Onboarding; Discord 101 |
| 1 | Introduction to Agents | What is an Agent?; What are LLMs?; Messages and Special Tokens; What are Tools?; Thought-Action-Observation Cycle; Thought, Internal Reasoning and the Re-Act Approach; Actions; Observe; Dummy Agent Library; first agent using smolagents |
| 2.1 | smolagents | Building Agents That Use Code; actions as code snippets or JSON blobs; Tools; Retrieval Agents; Multi-Agent Systems; Vision and Browser agents |
| 2.2 | LlamaIndex | LlamaHub; Components; Tools; Agents; Agentic Workflows |
| 2.3 | LangGraph | What is LangGraph?; Building Blocks; first LangGraph; Document Analysis Graph |
| 3 | Use Case for Agentic RAG | Agentic RAG; a RAG tool for guest stories; building and integrating tools; the Gala Agent |
| 4 | Final Project | What is GAIA?; the final hands-on; certificate |
| Bonus 1 | Fine-tuning an LLM for Function-calling | What is Function Calling?; fine-tune a model for function calling |
| Bonus 2 | Agent Observability and Evaluation | What is agent observability and evaluation?; monitoring and evaluating agents |
| Bonus 3 | Agents in Games with Pokemon | State of the art in using LLMs in games; build and launch a Pokémon battle agent |

### 1.7 Hugging Face MCP Course, and issue 225

- URLs opened: https://huggingface.co/learn/mcp-course/unit0/introduction (fetch), https://raw.githubusercontent.com/huggingface/mcp-course/main/units/en/_toctree.yml (fetch), https://github.com/huggingface/mcp-course/issues/225 (fetch).

| Unit | Title | Sections |
|---|---|---|
| 0 | Welcome to the MCP Course | Welcome |
| 1 | Introduction to Model Context Protocol | Key Concepts and Terminology; Architectural Components; The Communication Protocol; Understanding MCP Capabilities; MCP SDK; MCP Clients; Hugging Face MCP Server; Gradio MCP Integration |
| 2 | Use Case: End-to-End MCP Application | Building the Gradio MCP Server; Using MCP Clients with Your Application; Using MCP in Your AI Coding Assistant; Building an MCP Client with Gradio; Building Tiny Agents with MCP and the Hub; Local Tiny Agents with AMD NPU and iGPU Acceleration |
| 3 | Advanced MCP Development: Custom Workflow Servers | Custom Workflow Servers for Claude Code; Module 1 Build MCP Server; Module 2 GitHub Actions Integration; Module 3 Slack Notification; solution walkthrough |
| 3.1 | Use Case: Build a Pull Request Agent on the Hub | Setting Up the Project; Creating the MCP Server; MCP Client; Webhook Listener |

**Issue 225** (opened 10 September 2026 by matiaszabal, still open). Title: "Several Unit 1–3 pages describe pre-2026-07-28 MCP protocol behavior as current (stateless transport, HTTP+SSE deprecation, Sampling/MRTR)". What it says is out of date:

- **Lifecycle.** The course still teaches the `initialize` / `notifications/initialized` handshake and protocol-level sessions. The 2026-07-28 spec revision removed them: MCP is now stateless, with per-message `_meta` fields.
- **Transport.** Pages present HTTP+SSE as current. It has been deprecated since spec 2025-03-26, when Streamable HTTP replaced it. `quiz2` treats HTTP+SSE and Streamable HTTP as equally valid.
- **Sampling, Roots, Logging.** All three were deprecated in the 2026-07-28 revision, each with its own migration path. Sampling's path is to call LLM provider APIs directly. MRTR is the mechanism for server-initiated requests in the stateless model, not a replacement for Sampling. The author corrected this point in a comment on 18 September after janasefcikova raised it.
- **Affected pages.** `communication-protocol`, `mcp-clients`, `architectural-components`, `capabilities`, `key-concepts`, several Unit 2 pages, `quiz2`, and `build-mcp-server` (which uses the `list_roots()` session pattern).
- **Latest comment.** kubilaycaglayan, 2 December 2026: "Sampling still there as of today" (about the course content, so the fix had not landed).

Related: Anthropic's own "Model Context Protocol: Advanced topics" course (Sampling, notifications, Roots, STDIO, StreamableHTTP) is marked "retiring soon" on its page, with "Build an MCP server" recommended instead (see 1.17).

### 1.8 Sebastian Raschka, "Build a Large Language Model (From Scratch)" (Manning, 2024)

- URL opened: https://github.com/rasbt/LLMs-from-scratch (fetch). Citation on the page: Manning, 2024, ISBN 978-1633437166.
- Chapters: 1 Understanding Large Language Models; 2 Working with Text Data; 3 Coding Attention Mechanisms; 4 Implementing a GPT Model from Scratch; 5 Pretraining on Unlabeled Data; 6 Finetuning for Text Classification; 7 Finetuning to Follow Instructions.
- Appendices: A Introduction to PyTorch; B References; C Exercise Solutions; D Adding Bells and Whistles to the Training Loop; E Parameter-efficient Finetuning with LoRA.
- Bonus material in the repo:
  - Ch 2: BPE tokenizer from scratch; comparing BPE implementations; embedding layers versus linear layers; dataloader intuition; sliding-window data loading.
  - Ch 3: comparing efficient multi-head attention implementations; PyTorch buffers.
  - Ch 4: FLOPs analysis; KV cache; attention alternatives (Grouped-Query Attention, Multi-Head Latent Attention, Sliding Window Attention, Gated DeltaNet, DeepSeek Sparse Attention, Cross-Layer KV Sharing); Mixture-of-Experts.
  - Ch 5: alternative weight loading; pretraining on Project Gutenberg; hyperparameter optimization; a UI for the pretrained LLM; converting GPT to Llama; memory-efficient weight loading; extending the tiktoken tokenizer; PyTorch performance tips; architectures from scratch (Llama 3.2, Qwen3 dense and MoE, Gemma 3, Olmo 3, Tiny Aya, Qwen3.5, Gemma 4 E2B and E4B).
  - Ch 6: finetuning different layers and larger models; IMDb 50k; a UI for the spam classifier.
  - Ch 7: dataset utilities for near duplicates; evaluating instruction responses with the OpenAI API and Ollama; generating and improving an instruction dataset; generating a preference dataset; Direct Preference Optimization (DPO); a UI for the instruction-finetuned model.

### 1.9 Sebastian Raschka, "Build a Reasoning Model (From Scratch)" (Manning)

- URL opened: https://github.com/rasbt/reasoning-from-scratch (fetch). ISBN 9781633434677. The page's two citations disagree on the year (Chicago style says 2025, BibTeX says 2026).
- Chapters: 1 Understanding reasoning Models; 2 Generating Text with a Pre-trained LLM; 3 Evaluating Reasoning Models; 4 Improving Reasoning with Inference-Time Scaling; 5 Inference-Time Scaling via Self-Refinement; 6 Training Reasoning Models with Reinforcement Learning; 7 Improving GRPO for Reinforcement Learning; 8 Distilling Reasoning Models for Efficient Reasoning.
- Appendices: A References; B Exercise Solutions; C Qwen3 LLM Source Code; D Using larger LLMs; E Batching and throughput-oriented execution; F Common Approaches to LLM Evaluation; G Building a Chat Interface.
- Bonus: GPU-optimized model and `torch.compile()`; MATH-500 verifier scripts and a hybrid LaTeX parser; CoT prompting and self-consistency; Best-of-N and self-refinement; batched GRPO; advanced GRPO scripts (DeepSeek-V3.2-, Olmo3-, GDPO-style); distillation data generation via Ollama or OpenRouter; MMLU evaluation methods; leaderboards; LLM-as-a-judge.

### 1.10 Andrej Karpathy

**Neural Networks: Zero to Hero.** URLs opened: https://karpathy.ai/zero-to-hero.html and https://github.com/karpathy/nn-zero-to-hero (both fetch). The course page still says "ongoing". No chapter titles or timestamps are visible on either page.

| # | Title | Length | YouTube URL |
|---|---|---|---|
| 1 | The spelled-out intro to neural networks and backpropagation: building micrograd | 2h25m | https://www.youtube.com/watch?v=VMj-3S1tku0 |
| 2 | The spelled-out intro to language modeling: building makemore | 1h57m | https://www.youtube.com/watch?v=PaCmpygFfXo |
| 3 | Building makemore Part 2: MLP | 1h15m | https://youtu.be/TCH_1BHY58I |
| 4 | Building makemore Part 3: Activations & Gradients, BatchNorm | 1h55m | https://youtu.be/P6sfmUTpUmc |
| 5 | Building makemore Part 4: Becoming a Backprop Ninja | 1h55m | https://youtu.be/q8SA3rM6ckI |
| 6 | Building makemore Part 5: Building a WaveNet | 56m | https://youtu.be/t3YJ5hKiMQ0 |
| 7 | Let's build GPT: from scratch, in code, spelled out. | 1h56m | https://www.youtube.com/watch?v=kCc8FmEb1nY |
| 8 | Let's build the GPT Tokenizer | 2h13m | https://youtu.be/zduSFxRajkE |

Per-video content from the course page: (2) bigram character model, `torch.Tensor`, negative log likelihood; (3) learning rate tuning, hyperparameters, train/dev/test splits, under/overfitting; (4) activation and gradient statistics, diagnostics, BatchNorm; (5) manual backprop through a 2-layer MLP with BatchNorm, no `loss.backward()`; (6) tree-structured deeper model, `torch.nn`; (8) BPE `encode()`/`decode()`, tokenization quirks.

**microgpt.** URL opened: https://karpathy.github.io/2026/02/12/microgpt/ (fetch). Posted 12 February 2026. One file of about 200 lines of pure Python, no dependencies, that trains and runs a GPT. Post sections: Dataset; Tokenizer; Autograd; Parameters; Architecture; Training loop; Inference; Run it; Progression; Real stuff; FAQ. Uses about 32,000 names, a character tokenizer, a `Value` autograd class, a GPT-2-like model with RMSNorm and ReLU, and Adam. Code: https://gist.github.com/karpathy/8627fe009c40f57531cb18360106ce95 and https://karpathy.ai/microgpt.html.

**minbpe.** URL opened: https://github.com/karpathy/minbpe (fetch). 11.2k stars. Files: `base.py` (Tokenizer base class), `basic.py` (BasicTokenizer, plain BPE), `regex.py` (RegexTokenizer, regex split plus special tokens), `gpt4.py` (GPT4Tokenizer, reproduces tiktoken GPT-4), `train.py`, `exercise.md` (build-your-own progression), `lecture.md`.

**nanochat.** URL opened: https://github.com/karpathy/nanochat (fetch). 61.5k stars, 441 commits. "The best ChatGPT that $100 can buy". Pipeline by script: `tok_train.py`/`tok_eval.py` (GPT-4 style BPE), `base_train.py`/`base_eval.py` (CORE score, bits per byte), `chat_sft.py`, `chat_rl.py`, `chat_eval.py` with tasks (ARC, GSM8K, MMLU, HumanEval, SmolTalk), `engine.py` (KV-cache inference), `chat_cli.py`. Optimizer uses AdamW and Muon. `runs/` holds `speedrun.sh`, `miniseries.sh`, `scaling_laws.sh`, `runcpu.sh`. One dial, `--depth`. GPT-2-level speedrun is about 2 hours on 8×H100 (about $48; the README says about $15 on spot). Leaderboard entries: 4 March 2026 (ClimbMix dataset), 9 March and 14 March 2026 ("autoresearch round 1" and "round 2", 1.65 hours, CORE 0.2626). The fetched README text did not mention a midtraining stage or a web UI.

**autoresearch.** URL opened: https://github.com/karpathy/autoresearch (fetch). About 103k stars, 36 commits. An agent edits `train.py` (a cut-down nanochat), trains for a fixed 5 minutes, checks validation bits per byte, keeps or discards the change, and repeats (about 12 experiments per hour). `prepare.py` is fixed, `train.py` is the agent's file, `program.md` is the human's instruction file. Single NVIDIA GPU.

### 1.11 Udemy: Ed Donner, "AI Engineer Core Track: LLM Engineering, RAG, QLoRA, Agents"

- URL opened: https://www.udemy.com/course/llm-engineering-master-ai-and-large-language-models/ (browser). Last updated 9/2026. 8 sections, 210 lectures, 33h 21m.

| Section | Lecture-level topics (from the public curriculum list) |
|---|---|
| Week 1: Build Your First LLM Product: Exploring Top Models | Ollama and local models; Cursor and uv setup; first OpenAI call, system versus user prompts; website summarizer; frontier models compared (GPT, Claude, Gemini, Grok) and open-source models (Llama, Mistral, DeepSeek); HTTP endpoints versus the Python client; one client for many providers; base, chat and reasoning models; transformers overview; LSTMs to transformers; parameters; tokens, tiktoken, "illusion of memory"; context windows, API costs, token limits; brochure generator with JSON prompts, chained calls, streaming |
| Week 2: Build a Multi-Modal Chatbot: LLMs, Gradio UI, and Agents | multiple provider APIs; reasoning effort; OpenRouter; LangChain versus LiteLLM; LLM-to-LLM conversations; Gradio UIs with auth, streaming, markdown; chat UIs; system prompts and multi-shot prompting; how tool calling works; airline assistant with tools; multiple tool calls; tools with SQLite; multi-modal app with DALL-E 3 and text-to-speech |
| Week 3: Open-Source Gen AI: Automated Solutions with HuggingFace | Hub, models, datasets, Spaces; Colab and cloud GPUs; Stable Diffusion and FLUX; pipelines (sentiment, NER, Q&A, image, audio); tokenizers, chat templates, special tokens; Transformers low-level API and quantization; inside Llama (architecture, embeddings, decoder layers); token-by-token inference; meeting minutes with Whisper; synthetic data generator |
| Week 4: LLM Showdown: Evaluating Models for Code Gen & Business Tasks | model selection; Chinchilla scaling law; benchmarks (GPQA, MMLU-Pro, HLE) and their limits (contamination, overfitting); leaderboards (Artificial Analysis, Vellum, SEAL, LiveBench, LM Arena Elo); Python to C++ and Rust code generation across models; technical metrics versus business outcomes |
| Week 5: Mastering RAG | RAG fundamentals; embeddings and encoder models (word2vec to encoders); LangChain; chunking with text splitters; Chroma and FAISS; t-SNE visualizations; full pipeline with conversation history; RAG evals (MRR, nDCG, golden data, LLM as judge with structured outputs); chunking and embedding experiments; advanced RAG (query rewriting, query expansion, re-ranking, GraphRAG, semantic chunking with LLMs) without LangChain |
| Week 6: From Traditional ML to DL to fine-tuning a frontier model | dataset curation, dedup, weighted sampling, upload to the Hub; five-step strategy for applying LLMs to business problems, MLOps; batch processing with JSONL; baselines (linear regression, bag of words, random forest, XGBoost); first PyTorch neural network; human baseline; fine-tuning a frontier model through the OpenAI API, and when that fails |
| Week 7: Fine-tuned open-source model to compete with Frontier model | LoRA and QLoRA, hyperparameters, 8-bit and 4-bit quantization; data prep with token limits; base versus chat models; SFT Trainer with TRL; Weights & Biases monitoring, overfitting, checkpoint selection; cross-entropy loss |
| Week 8: Build Autonomous multi agent system | serverless deployment on Modal; deploying a fine-tuned model; RAG with Chroma, no LangChain; ensembles of RAG, neural network and fine-tuned model; structured outputs with Pydantic and constrained decoding; planning agent with tool orchestration; multi-agent system; Gradio UI |

### 1.12 Udemy: Ed Donner, "AI Engineer Agentic Track: The Complete Agent & MCP Course"

- URL opened: https://www.udemy.com/course/the-complete-agentic-ai-engineering-course/ (browser). Last updated 9/2026. 6 sections, 132 lectures, 20h 52m. Section titles are just "Week 1" to "Week 5" and "Week 6 - MCP", so the lecture titles carry the content.

| Section | Lecture-level topics |
|---|---|
| Week 1 | n8n no-code agent demo; what an agent is, workflows versus agents; design patterns (chaining, routing, orchestrator); risks, guardrails, evals and traps; providers compared, 8 LLMs through one OpenAI-compatible API; Ollama; LLM as a judge in an orchestration flow; agent landscape (frameworks, runtimes, tools, builders); how tool calling works; agent loop from scratch with a while loop; context engineering (memory, tools, RAG); "digital twin" agent with Gradio, deployed to Hugging Face Spaces; visible agent loop with checklist tools "like Claude Code" |
| Week 2 | OpenAI Agents SDK: asyncio, Agent/Trace/Runner, `function_tool`, memory with sessions; three ways to orchestrate (by code with `asyncio.gather`, agents as tools, handoffs); any LLM with the SDK; structured outputs; guardrails, sandboxes and MCP; deep research agent (planner, search, writer, email) |
| Week 3 | CrewAI: crews, flows, YAML agents and tasks; tools and context; structured outputs, custom tools, memory, hierarchical process; coding agent with a Docker sandbox; four-agent engineering team with Context7 MCP |
| Week 4 | LangChain ecosystem; LangGraph (graphs, state, nodes, edges, reducers, supersteps, checkpointers); LangSmith; memory and time travel; `create_agent`, middleware; browser automation with Playwright MCP; Deep Agents (the agent harness for long-running tasks, SKILL.md and progressive disclosure, file system and to-do tools, sub-agents and the task tool); human in the loop (approve and reject); "Sidekick" coworker with evaluator |
| Week 5 | Google ADK; the A2A protocol and agent cards; Strands Agents (AWS Bedrock); Pydantic AI; Microsoft Agent Framework, AutoGen and Semantic Kernel; Agno; Mastra (TypeScript); six frameworks building in parallel in one multi-agent loop |
| Week 6 - MCP | host, client, server; local versus remote servers; transports; Fetch, Playwright and Filesystem servers; why build a server (and when not to); marketplaces; FastMCP; context engineering with MCP servers; long-term memory and web search servers; agentic RAG with the Qdrant MCP server; progressive disclosure of tools; trading-floor capstone (trader and researcher agents, researcher-as-tool); observability, evaluation and feedback; FastAPI backend and React front end; choosing a framework |

### 1.13 Udemy: Mike X Cohen, "A deep understanding of AI large language model mechanisms"

- URL opened: https://www.udemy.com/course/dullms_x/ (browser). Last updated 8/2026. 40 sections, 329 lectures, 91h 2m. Companion repo opened: https://github.com/mikexcohen/LLM_course (fetch).

| Part | Sections | Notable lecture titles |
|---|---|---|
| 1 Tokenizations and embeddings | Words to tokens to numbers; Embeddings spaces | characters versus subwords versus words; byte-pair encoding to a desired vocab size; "How many r's in strawberry?"; tokenization in BERT; translating between tokenizers; compression ratios; tokenization in different languages; Zipf's law; Word2Vec versus GloVe versus GPT versus BERT; cosine similarity; unembeddings; position embeddings; training embeddings from scratch |
| 2 Large language models | Build a GPT; Pretrain LLMs; Fine-tune pretrained models; Instruction tuning | GELU versus ReLU; softmax and temperature; greedy, top-k, top-p; layernorm; tied output; causal masking by linear algebra; five models from embedding-only to full GPT-2 on GPU; "Do we really need Q?"; AdamW; SGD versus Adam versus AdamW; custom loss functions; numerical scaling issues; weight initializations; dropout; FineWeb; partial fine-tuning by freezing attention weights; PEFT; CodeGen for code completion; fine-tuning BERT for classification; gradient clipping and LR schedulers; system-user-assistant chatbots; RLHF |
| 3 Evaluating LLMs | Quantitative evaluations; Qualitative evaluations | perplexity; masked word prediction accuracy; HellaSwag; bitsandbytes; KL divergence; MAUVE; SuperGLUE; bias and fairness; non-technical benchmarks; black box evals; red-teaming; accuracy, coherence, relevance |
| 4 AI safety and mechanistic interpretability | AI safety; Interpretability | AI safety and alignment; in-context and few-shot learning; scaling and safety; "Hack an AI to steal a password!"; what mech interp is; criticisms of mech interp |
| 5 Observation (non-causal) mech interp | Investigating token embeddings (parts 1 and 2); Investigating neurons and dimensions; Investigating layers; Identifying circuits and components | t-SNE and DBSCAN; RSA; embedding arithmetic and analogies; linear semantic axes; SVD spectra; activation maximization (gradient ascent and data sampling); extracting activations with hooks; grammar, negation and proper-noun tuning in MLP neurons; logistic regression probes; similarities across Q, K, V matrices; effective dimensionality with PCA; mutual information; the Logit Lens; residual stream path length; what a circuit is; isolating attention heads; sparse probing; sparse autoencoders; generalized eigendecomposition |
| 6 Intervention (causal) mech interp | How to modify activations; Editing hidden states; Interfering with attention; Modifying MLP | activation editing; hidden-state scaling; measuring and correcting BERT's bias; activation patching with indirect object identification; skipping a layer; head ablation; attention head patching in IOI; lesioning MLP neurons; subspace removal |
| 7 Python tutorial | Colab and notebooks; data types; indexing and slicing; functions; flow control; data visualization; strings and texts; PyTorch | |
| 8 Deep learning intro | Math of deep learning; How models learn: gradient descent; Essence of deep learning modeling | |

### 1.14 Udemy: "Harness Engineering Masterclass: AI Coding Agents"

- URL opened: https://www.udemy.com/course/harness-engineering-masterclass-ai-coding-agents/ (browser). Created by Data Science Academy and School of AI. Last updated 7/2026. 14 sections, 37 lectures, 9h 25m.
- Several other Udemy courses have near-identical names ("Harness Engineering", "Agentic Harness Engineering", "Harness Engineering: Modern AI Software Development Bootcamp"). This is the one whose title matches.

| # | Section | Lectures |
|---|---|---|
| 1 | Introduction to Harness Engineering | Welcome to the Agent Era; Understanding AI Coding Agents |
| 2 | AI Coding Ecosystem | Modern AI Coding Tools; Choosing the Right Tool; Lab 1: Install and Compare AI Coding Tools |
| 3 | Harness Engineering Fundamentals | What is a Harness?; Inside an AI Agent; Lab 2: Build Your First AI Coding Harness |
| 4 | Claude Code Deep Dive | Architecture; Internals; Lab 3: Build a Claude Code Project |
| 5 | OpenAI Codex CLI | Architecture; Internals; Lab 4: Production Workflow with Codex CLI |
| 6 | Gemini CLI | Overview; Features; Lab 5: Gemini CLI Development Workflow |
| 7 | Shared Agent Architecture | Common Agent Components; Agentic Loop; walkthrough |
| 8 | Context Engineering | Context Windows; Project Memory; Lab 6: Optimize Context for Large Projects |
| 9 | Prompt Engineering for Coding Agents | Writing Better Prompts; Agent Instructions; Lab 7 |
| 10 | Tool Calling & Execution | AI Tool Calling; Permissions & Sandboxing; Lab 8 |
| 11 | MCP (Model Context Protocol) | Introduction to MCP; Building with MCP |
| 12 | Hooks, Skills & Automation | Hooks; Skills |
| 13 | Multi-Agent Engineering | Working with Multiple Agents; Agent Collaboration |
| 14 | Production Harness Engineering | Building Production Harnesses; Observability |

### 1.15 DeepLearning.AI

**"Agentic AI" (Andrew Ng).** URL opened: https://www.deeplearning.ai/courses/agentic-ai/ (fetch). Page says "Updated Dec 14, 2026".

| Module | Lessons |
|---|---|
| 1 Introduction to Agentic Workflows | What is agentic AI?; Degrees of autonomy; Benefits; Applications; Task decomposition: identifying the steps in a workflow; Evaluating agentic AI (evals); Agentic design patterns |
| 2 Reflection Design Pattern | Reflection to improve outputs; Why not just direct generation?; Chart generation workflow; Evaluating the impact of reflection; Using external feedback; lab: improving SQL generation with reflection |
| 3 Tool use | What are tools?; Creating a tool; Tool syntax; labs: functions into tools, email assistant; Code execution; MCP |
| 4 Practical Tips for Building Agentic AI | Evaluations; Error analysis and prioritizing next steps; More error analysis examples; Component-level evaluations; How to address problems you identify; Latency, cost optimization; Development process summary |
| 5 Patterns for Highly Autonomous Agents | Planning workflows; Creating and executing LLM plans; Planning with code execution; lab: customer service agent; Multi-agentic workflows; lab: market research team; Communication patterns for multi-agent systems |

**"Fine-tuning & RL for LLMs: Intro to Post-training" (Sharon Zhou).** URL opened: https://www.deeplearning.ai/courses/fine-tuning-and-reinforcement-learning-for-llms-intro-to-post-training/ (fetch). Page says "Updated Jul 17, 2026".

| Module | Lessons |
|---|---|
| 1 Post-Training Overview | Where post-training fits into LLM training; Intuitions behind fine-tuning and RL; Key components; example: Reasoning; example: Safety and security (RLAIF); Post-training in the wild |
| 2 Core techniques in Fine-Tuning and RL | Data: what you need and how to prepare it; Tokens for models to read/write data; Fine-tuning math: loss, gradients, weight updates; Hyperparameters and tuning; PEFT; RL: rewards and preference learning; RL: training objective and RLHF; RL: PPO and GRPO |
| 3 Evaluation as the North Star | Why evals are the north star; Test sets and metrics; RL test environments and monitoring RL updates; Reward hacking; Error analysis (why; diagnosing; errors to causes to fixes); How to invest in good evals; Red Teaming: real world failures |
| 4 Data Driven Post-Training | How much data you need; Data for fine-tuning; Data for RL; Synthetic data pipelines; Template engineering; Constitutional AI, revisited; Balancing data and rewards |
| 5 Production Considerations | A production post-training pipeline; Agents; RL promotion rules (go/no-go); Data-feedback flywheel; Monitoring and observability; Infrastructure; Production-ready checklist |

### 1.16 Coursera

**Deep Learning Specialization.** URLs opened (all fetch): https://www.coursera.org/specializations/deep-learning and the five course pages `/learn/neural-networks-deep-learning`, `/learn/deep-neural-network`, `/learn/machine-learning-projects`, `/learn/convolutional-neural-networks`, `/learn/nlp-sequence-models`. The specialization FAQ says it was last updated in April 2021.

| Course | Weeks |
|---|---|
| 1 Neural Networks and Deep Learning | W1 Introduction to Deep Learning. W2 Neural Networks Basics (logistic regression, cost function, gradient descent, derivatives, computation graph, vectorization, broadcasting). W3 Shallow Neural Networks (representation, activation functions, why non-linear, backprop intuition, random initialization). W4 Deep Neural Networks (forward and backward propagation, matrix dimensions, parameters versus hyperparameters) |
| 2 Improving Deep Neural Networks | W1 Practical Aspects (train/dev/test, bias/variance, regularization, dropout, normalizing inputs, vanishing/exploding gradients, weight initialization, gradient checking). W2 Optimization Algorithms (mini-batch, exponentially weighted averages, momentum, RMSprop, Adam, learning rate decay, local optima). W3 Hyperparameter Tuning, Batch Normalization and Programming Frameworks (tuning process, batch norm, softmax regression, TensorFlow) |
| 3 Structuring Machine Learning Projects | W1 ML Strategy (orthogonalization, single number metric, satisficing and optimizing metrics, dev/test distributions, human-level performance, avoidable bias). W2 ML Strategy (error analysis, cleaning mislabeled data, build first system quickly, mismatched distributions, transfer learning, multi-task learning, end-to-end deep learning) |
| 4 Convolutional Neural Networks | W1 Foundations (edge detection, padding, stride, pooling). W2 Case Studies (classic networks, ResNets, 1x1 convolutions, Inception, MobileNet, EfficientNet, transfer learning, data augmentation). W3 Object Detection (localization, sliding windows, IoU, non-max suppression, anchor boxes, YOLO, region proposals, U-Net, transpose convolutions). W4 Face Recognition and Neural Style Transfer (one-shot learning, Siamese network, triplet loss, style transfer) |
| 5 Sequence Models | W1 Recurrent Neural Networks (BPTT, language model and sequence generation, sampling, vanishing gradients, GRU, LSTM, bidirectional, deep RNNs). W2 NLP and Word Embeddings (Word2Vec, negative sampling, GloVe, sentiment classification, debiasing word embeddings). W3 Sequence Models and Attention (beam search, BLEU, attention model, speech recognition, trigger word detection). W4 Transformer Network (self-attention, multi-head attention) |

**Generative AI with Large Language Models.** URL opened: https://www.coursera.org/learn/generative-ai-with-llms (fetch). Instructors named: Chris Fregly, Antje Barth, Shelbee Eigenbrode. No update date on the page.

| Week | Videos |
|---|---|
| 1 Generative AI use cases, project lifecycle, and model pre-training | LLM use cases and tasks; Text generation before transformers; Transformers architecture; Generating text with transformers; Prompting and prompt engineering; Generative configuration; Generative AI project lifecycle; Pre-training large language models; Computational challenges of training LLMs; Efficient multi-GPU compute strategies; Scaling laws and compute-optimal models; Pre-training for domain adaptation (reading: BloombergGPT) |
| 2 Fine-tuning and evaluating large language models | Instruction fine-tuning; Fine-tuning on a single task; Multi-task instruction fine-tuning; Model evaluation; Benchmarks; PEFT; LoRA; Soft prompts |
| 3 Reinforcement learning and LLM-powered applications | Aligning models with human values; RLHF (obtaining feedback, reward model, fine-tuning with RL); Proximal policy optimization; Reward hacking; Scaling human feedback; Model optimizations for deployment; Using the LLM in applications; Interacting with external applications; chain-of-thought; Program-aided language models (PAL); ReAct; LLM application architectures; AWS SageMaker JumpStart; Responsible AI (reading: KL divergence) |

### 1.17 DataTalksClub

**LLM Zoomcamp.** URLs opened (all fetch): https://github.com/DataTalksClub/llm-zoomcamp, https://github.com/DataTalksClub/llm-zoomcamp/tree/main/cohorts/2026, https://datatalks.club/courses/llm-zoomcamp/2026. Latest cohort: **2026**, now closed and offered self-paced. Homework deadlines ran 22 June to 20 July 2026; the last project attempt closed 17 September 2026.

| Module | Topics |
|---|---|
| 1 Agentic RAG | RAG pipeline with keyword search; make it agentic with function calling |
| 2 Vector Search | semantic search with embeddings; minsearch, sqlitesearch, PGVector |
| 3 Orchestration | AI orchestration with Kestra |
| Workshop: Data Ingestion | dlt pipelines to ingest and analyze LLM traces; filesystem and REST API sources, DuckDB, marimo dashboards |
| 4 Evaluation | retrieval and answer quality; offline and online evaluation |
| 5 Monitoring | user feedback and system health; live dashboards |
| 6 Best Practices | LangChain; hybrid search; reranking |
| 7 End-to-End Project | a fitness assistant; then a capstone (knowledge base, retrieval pipeline, evaluation process, user interface, monitoring and feedback loops) |

**MLOps Zoomcamp.** URL opened: https://github.com/DataTalksClub/mlops-zoomcamp (fetch). The README says no live cohort is scheduled and "We don't plan to run a live cohort in 2026". It is self-paced. The 2025 banner suggests 2025 was the last live run.

| Module | Topics |
|---|---|
| 1 Introduction | What is MLOps?; MLOps maturity model; NY Taxi dataset; environment setup |
| 2 Experiment Tracking & Model Management | MLflow basics; model saving and loading; model registry |
| 3 Orchestration & ML Pipelines | workflow orchestration |
| 4 Model Deployment | online (web, streaming) versus offline (batch); Flask web service; streaming with AWS Kinesis and Lambda; batch scoring |
| 5 Model Monitoring | Prometheus, Evidently, Grafana; batch monitoring with Prefect, MongoDB, Evidently |
| 6 Best Practices | unit and integration testing; linting, formatting, pre-commit hooks; CI/CD with GitHub Actions; Infrastructure as Code (Terraform) |

### 1.18 UC Berkeley RDI: LLM Agents and Agentic AI MOOCs

- URLs opened (all fetch): https://rdi.berkeley.edu/education, https://rdi.berkeley.edu/agentic-ai/f25, https://agenticai-learning.org/f25, https://agenticai-learning.org/sp25, https://agenticai-learning.org/f24.
- **Latest edition found: Fall 2025.** The RDI education page lists nothing for 2026. `rdi.berkeley.edu/agentic-ai/sp26` and `/f26` both return 404, and `agenticai-learning.org/` still redirects to `/f25`.

| Fall 2025: Agentic AI (CS294/194-196; Dawn Song, Xinyun Chen) | Speaker |
|---|---|
| LLM Agents Overview | Yann Dubois, OpenAI |
| Evolution of system designs from an AI engineer perspective | Yangqing Jia, NVIDIA |
| Post-Training Verifiable Agents | Jiantao Jiao, NVIDIA |
| Agent Evaluation & Project Overview | (none listed) |
| Some Challenges and Lessons from Training Agentic Models | Weizhu Chen, Microsoft |
| Multi-Agent AI | Noam Brown, OpenAI |
| Predictable Noise in LLM | Sida Wang, Meta |
| AI Agents to Automate Scientific Discoveries | James Zou, Stanford |
| Practical Lessons from Deploying Real-World AI Agents | Clay Bavor, Sierra |
| Multi-Agent Systems in the Era of LLMs | Oriol Vinyals, Google DeepMind |
| Autonomous Agents: Embodiment, Interaction, and Learning | Peter Stone, UT Austin / Sony AI |
| Agentic AI Safety & Security | Dawn Song, UC Berkeley |

Earlier editions, for topic comparison:

- **Spring 2025, Advanced Large Language Model Agents:** Inference-Time Techniques for LLM Reasoning (Xinyun Chen); Learning to reason with LLMs (Jason Weston); On Reasoning, Memory, and Planning of Language Agents (Yu Su); Open Training Recipes for Reasoning in Language Models (Hanna Hajishirzi); Coding Agents and AI for Vulnerability Detection (Charles Sutton); Multimodal Autonomous AI Agents (Ruslan Salakhutdinov); Multimodal Agents: From Perception to Action (Caiming Xiong); AlphaProof: when reinforcement learning meets formal mathematics (Thomas Hubert); Language models for autoformalization and theorem proving (Kaiyu Yang); Bridging Informal and Formal Mathematical Reasoning (Sean Welleck); Abstraction and Discovery with Large Language Model Agents (Swarat Chaudhuri); Towards building safe and secure agentic AI (Dawn Song).
- **Fall 2024, Large Language Model Agents:** LLM Reasoning (Denny Zhou); LLM agents: brief history and overview (Shunyu Yao); Agentic AI Frameworks & AutoGen, and Building a Multimodal Knowledge Assistant (Chi Wang, Jerry Liu); Enterprise trends for generative AI (Burak Gokturk); Compound AI Systems & the DSPy Framework (Omar Khattab); Agents for Software Development (Graham Neubig); AI Agents for Enterprise Workflows (Nicolas Chapados); Towards a unified framework of Neural and Symbolic Decision Making (Yuandong Tian); Project GR00T: A Blueprint for Generalist Robotics (Jim Fan); Open-Source and Science in the Era of Foundation Models (Percy Liang); Measuring Agent capabilities and Anthropic's RSP (Ben Mann); Towards Building Safe & Trustworthy AI Agents (Dawn Song).

### 1.19 Anthropic: Claude Academy

- URLs opened: https://academy.claude.com/ and https://academy.claude.com/courses (fetch and browser). `anthropic.com/learn` redirects to academy.claude.com. `anthropic.skilljar.com` returned 403 and was not read.
- Catalog: 32 courses in five tracks.

| Track | Courses (lessons, length) |
|---|---|
| Start your journey | Claude 101 (9, 1.5 hr); Claude Code 101 (12, 1.5 hr); Introduction to Claude Cowork (14, 2.5 hr); Introduction to Claude Tag (11, 2.5 hr); Claude Platform 101 (13, 1.5 hr) |
| Learn the products | Claude Code in action (9, 1 hr); Build an MCP server (13, 2.5 hr); Introduction to Model Context Protocol (10, 1 hr); Model Context Protocol: Advanced topics (11, 1.5 hr; marked retiring soon); Introduction to subagents (4, 30 min); Introduction to agent skills (6, 1 hr); The AI-native SDLC playbook (14, 1.5 hr); Deploying Claude Enterprise with confidence (14, 2.5 hr) |
| Become AI fluent | AI Fluency: Framework and foundations (14, 4 hr); AI capabilities and limitations (13, 3.5 hr); Building effective human-agent teams (beta) (5, 45 min); AI Fluency for Scientists (beta) (40, 3 hr) |
| AI Fluency, for your world | For builders; creative work; educators; pK–12 educators; pK–12 Train the Trainer; facilitators; nonprofits; small businesses; students |
| Build with the API | Building with the Claude API (67, 9 hr); Tool use with the Messages API (9, 1.5 hr); Give Claude the right context (11, 2 hr); Introduction to evals (4, 1 hr); Claude with Amazon Bedrock (65, 8 hr); Claude on Google Cloud (66, 8.5 hr) |

Lesson lists opened for five courses (all fetch, under `https://academy.claude.com/courses/<slug>`):

- **Building with the Claude API.** Accessing Claude with the API (API key, requests, multi-turn, system prompts, temperature, streaming, structured data). Prompt evaluation (eval workflow, generating test datasets, model-based and code-based grading). Prompt engineering techniques (clear and direct, specific, XML tags, examples). Tool use (tool functions, schemas, message blocks, tool results, multiple tools, fine grained tool calling, the text edit tool, the web search tool). RAG and Agentic Search (chunking, embeddings, full flow, BM25 lexical search, a multi-index pipeline). Features of Claude (extended thinking, image support, PDF support, citations, prompt caching, code execution and the Files API). Model Context Protocol (clients, tools, server inspector, resources, prompts). Claude Code and computer use. Agents and workflows (parallelization, chaining, routing, environment inspection, workflows versus agents).
- **Give Claude the right context.** Send an image or PDF; Files API; show where answers come from; send only matching documents; check a request's size and cost; prompt caching for system prompts, documents and long conversations; batch requests; token efficiency for long tasks; server-side compaction; the memory tool.
- **Introduction to evals.** When to use what model; Build a minimum viable eval; Iterate the prompt before you upgrade the model; Evals in production: CI, batch, and drift.
- **Model Context Protocol: Advanced topics.** Sampling; log and progress notifications; Roots; JSON message types; the STDIO transport; the StreamableHTTP transport and state.
- **The AI-native SDLC playbook.** Plan (capture as intent.md); Design (requirements and design); Build (plan mode as default, the CLAUDE.md, skills as institutional knowledge, parallel sessions and subagents); Test (give Claude a feedback loop, continuous evals in CI); Deploy (AI in the PR review loop, hooks as approval gates, CI/CD integration); Maintain (closing the loop on metrics).

### 1.20 Full Stack Deep Learning

- **2022 course.** URL opened: https://fullstackdeeplearning.com/course/2022/ (fetch). Pre-Labs 1-3: CNNs, Transformers, and PyTorch+Lightning. Lecture 1: Course Vision and When to Use ML. Lecture 2: Development Infrastructure & Tooling (Lab 4: Experiment Management). Lecture 3: Troubleshooting & Testing (Lab 5). Lecture 4: Data Management (Lab 6: Data Annotation). Lecture 5: Deployment (Lab 7: Web Deployment). Lecture 6: Continual Learning (Lab 8: Model Monitoring). Lecture 7: Foundation Models. Lecture 8: ML Teams and Project Management. Lecture 9: Ethics.
- **LLM Bootcamp, Spring 2023.** URL opened: https://fullstackdeeplearning.com/llm-bootcamp/spring-2023/ (fetch). Lectures: Learn to Spell: Prompt Engineering; LLMOps; UX for Language User Interfaces; Augmented Language Models; Launch an LLM App in One Hour; LLM Foundations; Project Walkthrough: askFSDL; What's Next? Invited talks: Reza Shabani, How To Train Your Own LLM; Harrison Chase, Agents; Fireside Chat with Peter Welinder.

### 1.21 Visual explainers

| Resource | URL opened | What it shows |
|---|---|---|
| 3Blue1Brown, Neural Networks topic | https://www.3blue1brown.com/?topic=neural-networks (browser; `/topics/neural-networks` redirects here) | Nine lessons: But what is a Neural Network? (`/lessons/neural-networks`, 5 Oct 2017, interactive); Gradient descent, how neural networks learn (`/lessons/gradient-descent`); Analyzing our neural network (`/lessons/neural-network-analysis`, text only, interactive); Backpropagation, intuitively (`/lessons/backpropagation`); Backpropagation calculus (`/lessons/backpropagation-calculus`); Large Language Models explained briefly (`/lessons/mini-llm`); Transformers, the tech behind LLMs (`/lessons/gpt`, Deep Learning Chapter 5); Attention in transformers, step-by-step (`/lessons/attention`, Chapter 6); How might LLMs store facts (`/lessons/mlp`, Chapter 7). The topic page also lists "Cross-entropy: Compression ratios as loss functions" and a Welch Labs guest video, "But how do AI images and videos actually work?" (diffusion models, CLIP). |
| Transformer Explainer (Polo Club, Georgia Tech) | https://poloclub.github.io/transformer-explainer/ (fetch) | A live GPT-2 small (124M parameters, from nanoGPT, run in the browser with ONNX Runtime). Shows embedding, transformer blocks (multi-head self-attention, MLP), and output probabilities for the next token. The user types their own text, changes temperature, picks top-k or top-p, and hovers tokens to see attention weights. Article sections: What is a Transformer?; Transformer Architecture (Embedding; Transformer Block; Output Probabilities; Layer Normalization, Dropout, Residual Connections); Interactive Features; Video Tutorial; implementation. |
| LLM Visualization (Brendan Bycroft) | https://bbycroft.net/llm (browser) | A 3D walkthrough of every tensor in a GPT. The guided tour uses nano-gpt with 85,000 parameters that sorts six letters (C B A B B C to ABBBCC); green cells are numbers being processed and blue cells are weights. Chapters: Introduction; Preliminaries; Embedding; Layer Norm; Self Attention; Projection; MLP; Transformer; Softmax; Output. Model switcher: nano-gpt, GPT-2 (small), GPT-2 (XL), GPT-3. |
| AnimatedLLM (Zdeněk Kasner, Ondřej Dušek; Charles University) | https://animatedllm.github.io/ (browser) and https://arxiv.org/abs/2601.04213 (fetch; submitted 14 Dec 2025, revised 30 Jan 2026; TeachNLP 2026) | Step-by-step animations from pre-computed traces of open LLMs on curated inputs, run in the browser, aimed at non-experts. Four views: Text generation basics; How does Transformer generate text?; Training basics; How is Transformer trained? Plus a how-to page and a downloadable LLM cheatsheet PDF. It has a language switcher and a dark mode. |

---

## 2. Things that could not be read

- **O'Reilly's page for the evals book.** Blocked for both fetch and browser. The ToC comes from the Indian distributor's page for the Shroff/O'Reilly reprint.
- **anthropic.skilljar.com.** 403. The catalog was read at academy.claude.com.
- **Karpathy video chapter titles.** Not shown on the course page or the repo README. YouTube itself was not opened for chapters.
- **Maven lesson descriptions.** The fetch tool paraphrased them. Lesson titles are as returned.
- **Berkeley 2026.** No 2026 MOOC page exists at the URLs that follow the site's pattern.
- **Last-commit dates** for nanochat, autoresearch and minbpe were not in the fetched page text.

---

## 3. Topics in these outlines that the 17-module curriculum does not obviously cover

"Not obviously covered" means the topic does not appear in the module summary lines supplied. Some may sit inside a lesson whose title was not listed. Each item names the source.

### Foundations (modules 0 to 3)

1. **Training diagnostics and stability.** Activation and gradient statistics, BatchNorm, hand-written tensor-level backprop (Karpathy videos 4 and 5). Weight initialization, vanishing/exploding gradients, gradient checking, dropout and L2, learning rate decay, bias/variance (DL Specialization course 2; Cohen "Pretrain LLMs"). Module 1 says only "training basics".
2. **Tokenizers other than BPE.** WordPiece, Unigram, normalization and pre-tokenization, training a new tokenizer from an old one (HF LLM Course ch 6). Regex splitting and special tokens (minbpe). Tokenization across languages, translating between tokenizers, compression ratios (Cohen part 1).
3. **Static word embeddings.** Word2Vec, negative sampling, GloVe, debiasing embeddings (DL Specialization course 5 W2; Cohen "Embeddings spaces").
4. **Encoder and encoder-decoder models.** BERT, masked language modeling, token classification, translation, summarization, extractive QA (HF LLM Course ch 1 and 7). Fine-tuning for classification (Raschka ch 6; Cohen). Beam search and BLEU (DL Specialization course 5 W3).
5. **The Hugging Face stack as a skill.** Pipelines, Transformers, Datasets, the Hub, sharing models, model cards (HF LLM Course ch 2 to 5; Donner Core week 3).
6. **Resource accounting.** FLOPs, memory, arithmetic intensity, einops (CS336 lecture 2). FLOPs analysis (Raschka ch 4 bonus). "Memory math" and numerical representations (Huyen ch 7).
7. **Debugging and asking for help.** Debugging the training pipeline, writing a good issue (HF LLM Course ch 8). Troubleshooting and testing ML (FSDL 2022 lecture 3).

### Architectures, training, post-training (modules 4 to 6)

8. **Named attention variants.** Sliding window attention, Gated DeltaNet, DeepSeek Sparse Attention, cross-layer KV sharing (Raschka ch 4 bonus). Module 4 lists "sparse/linear attention" generically.
9. **Rebuilding current open models.** Llama 3.2, Qwen3 and Qwen3.5, Gemma 3 and 4, Olmo 3, Tiny Aya from scratch; converting GPT to Llama (Raschka ch 5 bonus). Inside Llama's layers (Donner Core week 3).
10. **GPU kernels, Triton, and parallelism as their own topics.** CS336 gives one lecture to kernels and Triton, two to parallelism, one to GPUs and TPUs, and a whole "Systems" assignment. Module 5 lists "multi-GPU" and module 7 lists "GPUs".
11. **Data sourcing and annotation.** Data sources and datasets (CS336 lecture 13). Data acquisition and annotation (Huyen ch 8). Argilla annotation workflow (HF LLM Course ch 10). Data annotation lab (FSDL lab 6).
12. **Fine-tuning choices beyond LoRA.** Model merging and multi-task fine-tuning (Huyen ch 7). Soft prompts (Coursera GenAI W2). Freezing layers (Cohen). "When to finetune, and finetuning versus RAG" (Huyen ch 7). Fine-tuning a hosted frontier model through a provider API, and when it makes things worse (Donner Core week 6). Fine-tuning for function calling (HF Agents bonus 1). Domain-adaptive pre-training (Coursera GenAI W1, BloombergGPT).
13. **Experiment tracking.** Weights & Biases run monitoring and checkpoint selection (Donner Core week 7). MLflow tracking and model registry (MLOps Zoomcamp module 2). Experiment management (FSDL lab 4). Learning curves (HF LLM Course ch 3).
14. **End-to-end "train a chat model" project.** nanochat runs tokenizer, pretraining, SFT, RL, eval and chat for under $100 with a public speedrun leaderboard and the Muon optimizer. Module 5 lists the parts but not the single project.
15. **RLVR as a named topic.** RL from verifiable rewards (CS336 lecture 16; Raschka reasoning repo). Module 6 lists GRPO and reward design.
16. **RLAIF and Constitutional AI; safety-oriented post-training.** Zhou modules 1 and 4. CS336 assignment 5 optional part on safety alignment.
17. **Operating RL in production.** RL test environments, monitoring RL updates, go/no-go promotion rules, data-feedback flywheel, template engineering, post-training infrastructure (Zhou modules 3 to 5). Post-training verifiable agents, and lessons from training agentic models (Berkeley F25).
18. **Specific test-time techniques.** Self-consistency, Best-of-N, self-refinement, verifier-based scoring on MATH-500 (Raschka reasoning ch 3 to 5). Module 6 says "test-time compute".

### Inference and building (modules 7 and 8)

19. **Pruning and model compression as a family.** "Model optimizations for deployment" (Coursera GenAI W3); "Model optimization" (Huyen ch 9). Module 7 lists quantization only.
20. **Inference performance metrics and serving choices.** Inference performance metrics, AI accelerators, inference service optimization (Huyen ch 9). Optimized inference deployment (HF LLM Course ch 2). Batching and throughput-oriented execution (Raschka reasoning appendix E). Serverless GPU deployment on Modal (Donner Core week 8).
21. **Planning an AI product.** Use case evaluation, setting expectations, milestone planning, maintenance, build versus buy (Huyen ch 1 and 4). When to use ML (FSDL lecture 1). Generative AI project lifecycle (Coursera GenAI W1). Technical metrics versus business outcomes (Donner Core week 4).
22. **Prompt management and prompt attacks.** Organize and version prompts; reverse prompt engineering; jailbreaking and prompt injection; information extraction; defenses (Huyen ch 5). Module 12 "protect" may cover the defenses.
23. **Provider features beyond text chat.** Image and PDF input, Files API, citations, batch API, extended thinking, code execution, text edit and web search tools, computer use, memory tool (Claude Academy: Building with the Claude API; Give Claude the right context). Reasoning effort settings (Donner Core week 2).
24. **Multi-provider plumbing and demo UIs.** One OpenAI-compatible client for many providers, OpenRouter, LiteLLM (Donner both tracks). Gradio demos and Hugging Face Spaces (HF LLM Course ch 9; Donner). Model router and gateway (Huyen ch 10).
25. **Generating images and speech from an app.** Image generation and text-to-speech in a chatbot; Whisper transcription (Donner Core weeks 2 and 3). Module 14 covers the models, not the app use.

### RAG, agents, evals, production (modules 9 to 12)

26. **RAG extras.** RAG beyond texts (Huyen ch 6). GraphRAG, query expansion, semantic chunking with LLMs, t-SNE views of embeddings (Donner Core week 5). Multi-index pipeline (Claude Academy). FAISS and Chroma (HF, Donner). Pipeline orchestration with Kestra and trace ingestion with dlt (LLM Zoomcamp). DSPy and compound AI systems (Berkeley F24).
27. **Multi-agent systems.** Multi-agentic workflows and communication patterns (Ng module 5). Orchestration by code, agents as tools, handoffs (Donner Agentic week 2). Multi-Agent AI (Berkeley F25, two lectures). Multi-Agent Engineering (Harness Masterclass). Module 10 lists subagents.
28. **Reflection, and planning with code execution.** Reflection design pattern with external feedback (Ng module 2). Planning with code execution (Ng module 5). Agents that write code as actions (HF Agents unit 2.1). PAL (Coursera GenAI W3).
29. **The wider framework list.** OpenAI Agents SDK, CrewAI, Google ADK, Pydantic AI, Strands, Microsoft Agent Framework and AutoGen, Agno, Mastra, LangChain Deep Agents (Donner Agentic weeks 2 to 5). smolagents and LlamaIndex workflows (HF Agents). n8n (Donner). Module 10 says "LangGraph & SDKs".
30. **A2A protocol.** Agent cards and Agent2Agent (Donner Agentic week 5).
31. **Browser, vision and computer-use agents.** Vision and browser agents (HF Agents 2.1). Playwright MCP browsing (Donner). Computer use (Claude Academy). Multimodal agents (Berkeley Sp25).
32. **Human in the loop, guardrails, sandboxes.** Approve and reject (Donner Agentic week 4). Guardrails (Donner week 2; Huyen ch 10; evals book ch 9). Docker sandbox for a coding agent (Donner week 3). Permissions and sandboxing (Harness Masterclass section 10). Hooks as approval gates (Claude Academy SDLC).
33. **Gemini CLI, and coding-agent workflow.** Gemini CLI gets its own section in the Harness Masterclass; module 13 names Claude and Codex. The AI-native SDLC playbook covers intent.md, plan mode, CLAUDE.md, AI in PR review.
34. **MCP currency.** HF issue 225 lists what the 2026-07-28 revision changed: stateless protocol, no initialize handshake, Sampling/Roots/Logging deprecated, HTTP+SSE long deprecated. Module 10's nine MCP lessons should be checked against it. Also: building MCP clients, marketplaces, progressive disclosure of tools (Donner week 6; HF MCP unit 2).
35. **Collaborative annotation.** Inter-annotator agreement, Cohen's kappa, alignment sessions, when a single expert is enough (evals book ch 4).
36. **Judge validation statistics.** Train/dev/test splits for the judge, correcting observed success rates for judge error, bootstrap intervals, judge drift (evals book ch 5 and 9). "Predictable Noise in LLM" (Berkeley F25). Module 11 lists "LLM judge" and "statistics".
37. **Multi-turn evaluation.** Session versus turn level, user simulators, perturbation testing, stratifying by conversation length (evals book ch 6).
38. **Synthetic scenarios before launch.** Dimensions, tuples, queries (evals book ch 3; Maven L2). Synthetic query-answer pairs for RAG (ch 7).
39. **Tool-call evaluation and trace analysis.** Four stages of a tool call, transition failure heatmap (evals book ch 8). Clustering and semantic search over traces (ch 11). Component-level evals (Ng module 4).
40. **Human review tooling.** Custom review interfaces, trace sampling strategies, EvalGen and DocWrangler case studies (evals book ch 10).
41. **Safety and adversarial evaluation; red teaming.** Maven L6; evals book ch 8; Zhou module 3; Cohen part 3.
42. **Reference-based and comparative metrics.** Similarity against reference data, comparative evaluation and Elo arenas (Huyen ch 3; Donner Core week 4). MAUVE, KL divergence, HellaSwag, SuperGLUE, bits per byte (Cohen part 3; Huyen ch 3). Benchmark contamination (Donner). GAIA (HF Agents unit 4).
43. **Cost levers by name.** Model cascades, routing, batching, cache-friendly prompts, joint cost-accuracy optimization (evals book ch 12; Maven L7 and L8). Module 12 lists "save".
44. **Classic MLOps.** Model registry, workflow orchestration, batch versus online versus streaming deployment, drift monitoring with Evidently/Prometheus/Grafana, testing and linting, Infrastructure as Code (MLOps Zoomcamp). Development infrastructure and tooling, data management, continual learning in production (FSDL 2022).
45. **User feedback design.** Extracting conversational feedback, feedback design and its limits (Huyen ch 10). Monitoring user feedback (LLM Zoomcamp module 5).
46. **Teams and process.** ML Teams and Project Management (FSDL lecture 8). ML strategy: orthogonalization, single-number metric, human-level performance, mismatched data (DL Specialization course 3). Building effective human-agent teams; Deploying Claude Enterprise (Claude Academy).

### Beyond text, interpretability, frontier, and cross-cutting (modules 14 to 16)

47. **Classic vision tasks.** ResNet, Inception, MobileNet, EfficientNet; object detection (YOLO, anchor boxes, non-max suppression); segmentation (U-Net); face recognition (Siamese, triplet loss); neural style transfer (DL Specialization course 4). WaveNet (Karpathy video 6).
48. **AI safety, alignment, ethics, bias, policy as a subject.** Ethics (FSDL lecture 9). Bias and limitations (HF ch 1). Responsible AI; aligning models with human values (Coursera GenAI W3). AI safety and alignment; assessing bias and fairness (Cohen parts 3 and 4). Agentic AI Safety & Security; Anthropic's RSP; evidence-based AI policy (Berkeley). The curriculum has agent safety and "protect", but no lesson on safety or ethics as a field.
49. **Interpretability checklist.** Module 15 has no sub-topics listed. Cohen's course gives: logit lens, activation maximization, hooks, linear and sparse probing, sparse autoencoders, RSA, effective dimensionality, mutual information, circuits, attention-head ablation, activation patching on indirect object identification, MLP lesioning, subspace removal, criticisms of mech interp. 3Blue1Brown adds "How might LLMs store facts".
50. **Formal mathematics and science agents.** AlphaProof, autoformalization, theorem proving, bridging informal and formal reasoning (Berkeley Sp25, three lectures). AI agents to automate scientific discoveries (Berkeley F25). Neural and symbolic decision making (Berkeley F24).
51. **AI fluency.** Delegation, description, discernment, diligence; AI capabilities and limitations (Claude Academy). Non-engineering, but four courses of the catalog.
52. **Cloud platform variants.** Claude with Amazon Bedrock; Claude on Google Cloud (Claude Academy). SageMaker JumpStart (Coursera GenAI). Strands on Bedrock (Donner).
53. **Agents in games.** Pokémon battle agent (HF Agents bonus 3). Connect Four reasoning leaderboard (Donner Core week 4).
