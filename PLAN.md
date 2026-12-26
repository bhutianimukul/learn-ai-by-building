# Plan

One line per lesson: what the reader builds, and the main source with its date. `(m)` marks a moving topic (30-day review). `[x]` means live and checked. Lessons are listed in teaching order inside each module; modules are listed in the job-first order the reader follows: 0, 8 to 13, 1 to 7, 14 to 16.

Sources in this file were opened on the date in `research/plan-sources.md`. A source marked `?` has not been opened yet and must be opened before its lesson is written.

Every lesson follows `AUTHORING.md`. Every module ends with a project lesson, and modules 8 to 12 also end with a system design question.

---

## 0 · See the whole thing — `0-start`

Goal: by the end the reader has run a model, built an agent loop, and can use every basic word correctly.

- [x] `run-a-tiny-model` **Run a tiny model** — build: load a small open model in the browser, type a prompt, see the top next-token probabilities, and write the generate loop that picks one and repeats · source: Transformers.js docs
- [x] `just-enough-python` **Just enough Python** — build: the ten Python constructs every later lesson uses (lists, dicts, comprehensions, functions, classes, f-strings, slicing), each as a fill-the-gap cell · source: Python tutorial, docs.python.org
- [x] `just-enough-numpy` **Just enough NumPy** — build: arrays, shapes, broadcasting and `@`, by rewriting three loops as one-line array operations and timing both · source: NumPy quickstart
- [x] `agent-loop-in-40-lines` **An agent in 40 lines** — build: a loop that calls a model, runs the tool it asks for, returns the result and stops; runs on the local model or a real API with a key · source: Anthropic, Building effective agents (2024)
- [x] `what-an-llm-is` **What an LLM is** — build: a next-word predictor from a count table, then the same loop around the neural model from lesson 1, to see that the loop is identical · source: Karpathy, Intro to Large Language Models (2023)
- [x] `training-vs-inference` **Training against inference** — build: train the count model on a paragraph (training), then freeze it and generate (inference); measure which one costs time · source: Karpathy, makemore part 1 (2022)
- [x] `kinds-of-models` **(m) Base, chat and reasoning models; open and closed** — build: send one prompt to a base model and a chat-templated model and see the raw text each one actually receives · source: Hugging Face chat templates docs; vendor model pages
- [x] `tokens-and-cost` **Tokens and cost** — build: a token counter and a price calculator for your own text, checked against a real tokenizer · source: OpenAI tiktoken; Anthropic token counting docs
- [x] `context-window-and-limits` **(m) Context window and token limits** — build: fill a simulated window until it overflows; a budget function for input, output and reasoning tokens; a rate-limit simulator · source: Anthropic and OpenAI model limit docs
- [x] `messages` **Messages** — build: a chat client by hand that resends the whole conversation each turn; delete the history and watch the model "forget" · source: Anthropic Messages API docs
- [x] `sampling` **Sampling: temperature and top-p** — build: temperature, top-k and top-p from scratch on live probabilities from the local model · source: Holtzman et al., nucleus sampling (2019)
- [x] `embeddings-map` **Embeddings** — build: embed your own sentences with a small local model, compute cosine similarity by hand, and place them on a 2-D map · source: Sentence-BERT (2019); Transformers.js feature-extraction docs
- [x] `follow-an-ai-conversation` **(m) Follow an AI conversation** — build: decode a real model release announcement line by line: parameters, context length, benchmark names, quantization labels, prices · source: a current vendor release post and model card
- [x] `project-tiny-assistant` **Project: a tiny assistant** — build: combine the loop, messages, a token budget and sampling settings into one command-line chat script · source: this module

## 8 · Building with models — `8-building`

- [x] `first-api-call` **(m) Your first API call** — build: one request by raw HTTP, then with the SDK; read every field of the response, including usage and stop reason · source: Anthropic Messages API; OpenAI Responses API docs
- [x] `choosing-a-model` **(m) Choosing a model on your own task** — build: a harness that runs 20 of your own examples through three models and reports quality, cost and latency side by side · source: Chip Huyen, AI Engineering ch. 4 (2025)
- [x] `when-not-to-use-an-llm` **When a problem does not need an LLM** — build: solve one task three ways (regex, a small classifier, an LLM) and compare accuracy, cost and latency · source: Chip Huyen, AI Engineering ch. 1 (2025)
- [x] `is-this-worth-building` **Is this worth building?** — build: score three product ideas on value, risk, data and a first milestone; write the one-paragraph case a non-engineer can follow · source: Chip Huyen, AI Engineering ch. 1 and 4 (2025)
- [x] `prompting-clear-instructions` **Prompting 1: say exactly what you want** — build: turn a vague prompt into a specific one in five measured edits · source: Anthropic prompt engineering docs
- [x] `prompting-examples` **Prompting 2: examples** — build: add, order and vary few-shot examples and measure the change on a labelled set · source: Brown et al., GPT-3 (2020); Anthropic multishot docs
- [x] `prompting-reasoning` **(m) Prompting 3: reasoning** — build: compare no reasoning, written step-by-step reasoning and a reasoning model on problems where each wins · source: Wei et al., Chain-of-Thought (2022); vendor extended-thinking docs
- [x] `prompting-long-documents` **Prompting 4: long documents** — build: place a fact at the start, middle and end of a long prompt and measure recall; then fix it with structure and quoting · source: Liu et al., Lost in the Middle (2023)
- [x] `prompt-versioning` **Prompts are code: versioning** — build: a prompt registry with ids, hashes, templates and a changelog, wired to the eval from this module · source: Chip Huyen, AI Engineering ch. 5 (2025)
- [x] `prompt-optimisation` **(m) Automatic prompt optimisation** — build: a small optimiser that proposes prompt edits, scores them on a dev set and keeps the best; then see what DSPy adds · source: DSPy docs and paper (2023); GEPA (2025)
- [x] `structured-output` **(m) Structured output** — build: get JSON three ways (ask nicely, validate and retry, schema-constrained) and count failures in 100 runs · source: OpenAI and Anthropic structured output docs
- [x] `tool-calling` **Tool calling** — build: define two tools, parse the model's tool request, run it, return the result; handle parallel calls and a tool error · source: Anthropic tool use docs
- [x] `streaming` **Streaming** — build: parse server-sent events by hand, render tokens as they arrive, and measure time to first token against total time · source: Anthropic streaming docs; WHATWG SSE
- [x] `errors-and-retries` **Errors, timeouts and retries** — build: a client wrapper with timeouts, exponential backoff with jitter and idempotency, tested against a fault-injecting fake server · source: AWS Architecture Blog, Exponential Backoff and Jitter (2015); vendor error docs
- [x] `testing-code-that-calls-a-model` **Testing code that calls a model** — build: unit tests with a fake model, record and replay, and the line between a test and an eval · source: Chip Huyen, AI Engineering ch. 4 (2025); the vendors' SDK testing docs, opened on the day of writing
- [x] `prompt-attacks` **(m) Prompt attacks: extraction, jailbreaks, injection** — build: extract a system prompt and inject an instruction into your own app, then add the first defences and measure them · source: Chip Huyen, AI Engineering ch. 5 (2025); OWASP Top 10 for LLM Applications
- [x] `images-and-files` **(m) Images, PDFs and files as input** — build: send an image and a PDF, see how they are counted in tokens, and extract a table from each · source: Anthropic vision and PDF docs
- [x] `first-eval` **Your first eval** — build: 20 examples, one code check, one pass-rate number, and a rule: no prompt change ships without running it · source: Shankar and Husain, Evals for AI Engineers (2026)
- [x] `project-document-extraction` **Project: document extraction** — build: invoices to validated JSON, with a schema, retries and an eval · source: this module
- [x] `project-classification-at-scale` **(m) Project: classification at scale** — build: classify 10,000 support tickets with batching, caching and a confusion matrix; compare with a logistic-regression baseline · source: vendor batch API docs
- [x] `project-summarising` **Project: summarising** — build: summarise a long document with stuff, map-reduce and refine, and check each for missing facts · source: Chip Huyen, AI Engineering (2025)
- [x] `project-text-to-sql` **Project: text to SQL** — build: a question becomes SQL over SQLite, with schema selection, a dry run and execution checks · source: Swiggy Bytes, Hermes; BIRD benchmark
- [x] `project-voice-assistant` **(m) Project: a voice assistant** — build: speech to text, a model turn and text to speech, with a latency budget for each stage and barge-in · source: vendor realtime API docs
- [x] `ux-showing-uncertainty` **Design: showing uncertainty** — build: three interfaces for the same answer (bare, with sources, with confidence) and decide which misleads least · source: Google PAIR Guidebook
- [x] `ux-correction-and-undo` **Design: correction, waiting and undo** — build: a streaming answer with stop, edit, regenerate, undo and a waiting state that tells the truth · source: Microsoft HAX guidelines (2019)
- [x] `system-design-building` **System design: an extraction service** — build: your own design on a blank canvas, then a scoring guide · source: this module

## 9 · Search, vector databases and RAG — `9-rag`

One project that grows: question answering over your own documents.

- [x] `keyword-search-bm25` **Keyword search: build BM25** — build: an inverted index and BM25 scoring from scratch over a small document set · source: Robertson and Zaragoza, The Probabilistic Relevance Framework (2009)
- [x] `semantic-search` **Semantic search with embeddings** — build: embed documents and a query, rank by cosine similarity in NumPy · source: Sentence-BERT (2019)
- [x] `keyword-vs-semantic` **Keyword against semantic, side by side** — build: one query box, two result lists; find five queries where each side wins · source: BEIR benchmark (2021)
- [ ] `choosing-an-embedding-model` **(m) Choosing an embedding model** — build: score three embedding models on your own 30 query-document pairs; dimensions, Matryoshka truncation, cost · source: MTEB leaderboard; Matryoshka Representation Learning (2022)
- [x] `brute-force-search` **Vector search by brute force** — build: exact k-nearest-neighbour in NumPy, timed at 1k and 100k vectors, and worked out for 1M · source: FAISS wiki
- [x] `hnsw-1-the-graph` **HNSW 1: a graph you can walk** — build: a single-layer navigable graph with greedy search · source: Malkov and Yashunin, HNSW (2016)
- [x] `hnsw-2-layers-and-recall` **HNSW 2: layers, and speed against recall** — build: the full layered index; turn `M` and `ef` and plot recall against query time · source: Malkov and Yashunin, HNSW (2016)
- [x] `ivf` **IVF: search only the nearby clusters** — build: k-means cells and `nprobe` · source: FAISS documentation
- [x] `product-quantization` **Product quantization: shrink the vectors** — build: PQ codes and asymmetric distance; measure memory saved and recall lost · source: Jégou et al., Product Quantization (2011)
- [x] `metadata-filtering` **Metadata filtering** — build: pre-filter, post-filter and filtered graph search, and the query where each breaks · source: Qdrant filtering docs
- [x] `updates-and-deletes` **Updates and deletes** — build: tombstones and rebuilds in your HNSW; measure recall drift after churn · source: pgvector README; Qdrant docs
- [x] `pgvector` **(m) pgvector: vectors in Postgres** — build: tables, an HNSW index, a hybrid SQL query, in a Colab notebook · source: pgvector README
- [x] `a-dedicated-vector-database` **(m) A dedicated database: Qdrant** — build: the same data and queries in Qdrant; collections, payloads, quantization · source: Qdrant docs
- [x] `when-postgres-is-enough` **When plain Postgres is enough** — build: a sizing calculator from vector count, dimension, queries per second and filter needs to a recommendation · source: Notion (2026) and Yelp (2026) engineering posts
- [x] `parsing-pdfs` **Getting data in 1: PDFs** — build: extract text from a real PDF and see what layout, columns and headers do to it · source: pypdf and PyMuPDF docs
- [x] `tables-scans-and-ocr` **(m) Getting data in 2: tables, scans, OCR and vision models** — build: compare OCR and a vision model on a scanned table and score cell accuracy · source: Docling and vendor PDF docs
- [x] `web-pages` **Getting data in 3: web pages** — build: HTML to clean main text; boilerplate removal; respecting robots.txt · source: trafilatura docs
- [x] `cleaning-and-metadata` **Getting data in 4: cleaning and metadata** — build: dedupe, normalise and attach source, date and section to every chunk · source: Chip Huyen, AI Engineering (2025)
- [x] `keeping-an-index-in-sync` **Keeping an index in sync** — build: content hashes and an incremental upsert job that handles edits and deletions · source: LlamaIndex ingestion pipeline docs
- [x] `chunking` **Chunking** — build: fixed, sentence, recursive and structure-aware chunkers; change the size and watch the answer change · source: Chroma, Evaluating Chunking Strategies (2024)
- [x] `rag-from-scratch` **RAG from scratch** — build: load, chunk, embed, retrieve, assemble the prompt and answer, in about 80 lines · source: Lewis et al., RAG (2020)
- [x] `citations` **Citations** — build: answers that quote their chunk ids, and a checker that every citation exists and supports the sentence · source: Anthropic citations docs
- [x] `saying-i-dont-know` **Saying "I don't know"** — build: a relevance threshold and an abstain instruction; measure answered-wrong against refused-right · source: Chip Huyen, AI Engineering (2025)
- [x] `hybrid-search` **Better RAG 1: hybrid search** — build: fuse BM25 and vector results with reciprocal rank fusion · source: Cormack et al., Reciprocal Rank Fusion (2009)
- [x] `reranking` **Better RAG 2: reranking** — build: retrieve 50, rerank to 5 with a cross-encoder, measure the gain and the latency · source: Nogueira and Cho, Passage Re-ranking with BERT (2019)
- [x] `query-rewriting` **Better RAG 3: query rewriting** — build: multi-query, HyDE and decomposition; find when each hurts · source: Gao et al., HyDE (2022)
- [ ] `contextual-retrieval` **Better RAG 4: contextual retrieval** — build: prepend a generated context line to each chunk before indexing and measure failed retrievals · source: Anthropic, Introducing Contextual Retrieval (2024)
- [x] `parent-child-chunks` **Better RAG 5: parent and child chunks** — build: search small, return large · source: LlamaIndex auto-merging retriever docs
- [ ] `fine-tuning-embeddings` **Better RAG 5b: fine-tune the embedding model** — build: mine hard negatives from your own queries and measure recall before and after (Colab) · source: Sentence Transformers training docs
- [x] `graphrag` **(m) Better RAG 6: GraphRAG** — build: extract entities and relations into a small graph and answer a question no single chunk can · source: Edge et al., From Local to Global (2024); LinkedIn (2024)
- [x] `tree-retrieval` **(m) Better RAG 7: tree and page-index retrieval** — build: a table-of-contents tree the model navigates instead of a vector index · source: RAPTOR (2024); PageIndex repository
- [x] `multimodal-documents` **(m) Better RAG 8: multimodal documents** — build: retrieve page images directly and compare with OCR-then-text · source: ColPali (2024)
- [x] `retrieval-metrics` **Measuring 1: recall@k, MRR, nDCG** — build: each metric from scratch on a labelled set · source: Manning et al., Introduction to Information Retrieval ch. 8 (2008)
- [x] `faithfulness` **Measuring 2: faithfulness** — build: split an answer into claims and check each against the retrieved text · source: Es et al., RAGAS (2023)
- [x] `retrieval-or-generation` **Measuring 3: did retrieval or generation fail?** — build: a triage script that labels every wrong answer as retrieval miss, ranking miss or generation error · source: Shankar and Husain, Evals for AI Engineers (2026)
- [ ] `langchain` **(m) The same project in LangChain** — build: rebuild the assistant with the current API and line it up against your version · source: LangChain docs
- [ ] `llamaindex` **(m) The same project in LlamaIndex** — build: rebuild it again; what each framework hides, saves and costs · source: LlamaIndex docs
- [x] `agentic-search` **(m) RAG today 1: agentic search** — build: give the model a search tool and let it issue several queries · source: Anthropic, Effective context engineering for AI agents (2025)
- [x] `file-search-with-grep` **(m) RAG today 2: file search with grep** — build: answer questions over a folder with only list, grep and read tools · source: Claude Code docs; Cursor, semantic search post (2025)
- [x] `long-context-and-caching` **(m) RAG today 3: long context and prompt caching** — build: put the whole corpus in the prompt with caching and compute cost per question · source: Anthropic prompt caching docs
- [x] `rag-or-not` **(m) RAG today 4: which one, when** — build: run the same 30 questions through RAG, agentic search, grep and long context; compare quality, cost and speed · source: this module's own measurements
- [x] `access-control` **Production 1: access control per user** — build: filter by permission at query time and prove a user cannot retrieve another user's chunk · source: OWASP LLM Top 10
- [x] `stale-documents` **Production 2: stale documents** — build: freshness metadata, time-aware ranking and an expiry job · source: Notion (2026)
- [x] `injection-through-documents` **Production 3: prompt injection through documents** — build: poison one document, see whether the assistant obeys it, then defend and measure · source: Greshake et al., Not what you've signed up for (2023)
- [x] `rag-caching-and-cost` **Production 4: caching and cost** — build: embedding cache, retrieval cache, answer cache, and the cost of a question before and after · source: vendor pricing pages
- [x] `system-design-rag` **System design: search over a company's documents** — build: your design, then a scoring guide · source: this module
- [x] `project-document-assistant` **Project: the document assistant** — build: the portfolio service, version 1: ingestion, hybrid retrieval, citations, abstention and a retrieval eval · source: this module

## 10 · Agents and harnesses — `10-agents`

- [x] `the-loop` **The loop** — build: an agent from scratch: call the model, run the tool, return the result, repeat · source: Anthropic, Building effective agents (2024)
- [x] `stopping-safely` **Stopping safely** — build: turn limits, token budgets, loop detection and a clean final answer when the budget runs out · source: OpenAI, Unrolling the Codex agent loop (2026)
- [x] `tool-design-names-and-descriptions` **Tools 1: names and descriptions** — build: fix a bad tool description and watch the agent start choosing correctly, measured over 20 tasks · source: Anthropic, Writing effective tools for agents (2025)
- [x] `tool-design-inputs-and-errors` **Tools 2: inputs, outputs and error messages** — build: schemas that prevent mistakes, small results, and errors that tell the model what to do next · source: Anthropic, Writing effective tools for agents (2025)
- [x] `react` **ReAct: reason, act, observe** — build: the ReAct trace format by hand, and why native tool calling replaced the text format · source: Yao et al., ReAct (2022)
- [x] `pattern-chaining-and-routing` **Patterns 1: chaining and routing** — build: a prompt chain with a gate, and a router that sends easy and hard requests to different prompts · source: Anthropic, Building effective agents (2024)
- [x] `pattern-parallel-and-voting` **Patterns 2: parallel calls and voting** — build: sectioning and voting, with cost and latency measured · source: Anthropic, Building effective agents (2024)
- [x] `pattern-reflection` **Patterns 3: reflection and evaluator-optimizer** — build: a generate, critique, revise loop and a test of when it helps · source: Andrew Ng, Agentic AI course (2025)
- [x] `pattern-planning` **Patterns 4: planning** — build: plan first, then execute, with re-planning on failure · source: Berkeley LLM Agents MOOC
- [x] `pattern-orchestrator` **Patterns 5: orchestrator and workers** — build: a lead agent that splits a task, runs workers and merges results · source: Anthropic, How we built our multi-agent research system (2025)
- [x] `multi-agent-handoffs` **(m) Patterns 5b: handoffs between agents** — build: a triage agent that hands a conversation to a specialist with the right context, and the ways that fails · source: OpenAI Agents SDK handoffs docs; Andrew Ng, Agentic AI (2025)
- [x] `code-as-action` **(m) Patterns 5c: code as the action** — build: let the agent write and run a short program instead of ten tool calls; compare tokens and success rate · source: Wang et al., CodeAct (2024); Anthropic, Code execution with MCP (2025)
- [x] `human-approval` **Patterns 6: human approval** — build: pause before a risky tool call, show the exact action, resume or reject · source: Claude Code permissions docs
- [x] `workflow-or-agent` **When a plain workflow beats an agent** — build: the same task as fixed code and as an agent; compare success rate, cost and variance · source: Anthropic, Building effective agents (2024)
- [x] `mcp-1-why` **(m) MCP 1: why it exists** — build: connect three tools to two apps by hand (six integrations), then through one protocol (five) · source: MCP specification 2026-07-28, architecture
- [x] `mcp-2-messages-by-hand` **(m) MCP 2: the messages by hand** — build: a tiny server and client in plain Python that exchange real JSON-RPC · source: MCP specification 2026-07-28
- [x] `mcp-3-a-real-server` **(m) MCP 3: a real server with the SDK** — build: tools, resources and prompts over stdio · source: MCP Python SDK docs
- [x] `mcp-4-inspect-and-connect` **(m) MCP 4: Inspector, Claude Code and Codex** — build: test the server with MCP Inspector, then connect it to both coding agents · source: MCP Inspector docs; Claude Code and Codex MCP docs
- [x] `mcp-5-remote` **(m) MCP 5: a remote server** — build: Streamable HTTP, authentication and deployment · source: MCP specification 2026-07-28, transports and authorization
- [x] `mcp-6-a-useful-one` **(m) MCP 6: a useful server** — build: a server over your notes or a public API with good errors, paging and small results · source: Anthropic, Writing effective tools for agents (2025)
- [x] `mcp-7-security` **(m) MCP 7: security** — build: poison a tool description, watch the attack work, then apply least privilege and review · source: MCP security best practices; OWASP Top 10 for Agentic Applications
- [x] `mcp-8-old-against-new` **(m) MCP 8: old against new** — build: migrate a 2025-06-18 server to 2026-07-28 and write a checklist for spotting outdated tutorials · source: MCP changelog 2026-07-28
- [x] `mcp-9-when-not-to` **(m) MCP 9: when not to use MCP** — build: the same capability as a function, a CLI, a skill and an MCP server; count tokens and moving parts · source: Anthropic skills docs
- [x] `context-engineering-what-fills-the-window` **(m) Context engineering 1: what fills the window** — build: a context inspector that shows instructions, tools, files, history and results by token count on every turn · source: Anthropic, Effective context engineering for AI agents (2025)
- [x] `context-engineering-trimming` **(m) Context engineering 2: trim it** — build: cut tool definitions, results and history, and compare quality and cost · source: Anthropic, Effective context engineering for AI agents (2025)
- [x] `compaction-build-it` **(m) Compaction 1: build it** — build: run an agent until the window is nearly full and write the summarise-and-continue step · source: Claude Code docs; OpenAI Codex repository
- [x] `compaction-what-it-forgot` **(m) Compaction 2: test what it forgot** — build: plant ten facts, compact, and quiz the agent · source: this lesson's own measurements
- [x] `compaction-alternatives` **(m) Compaction 3: the alternatives** — build: dropping old tool results, notes in files and subagents, compared on the same long task · source: Anthropic context editing and memory tool docs
- [x] `memory` **(m) Memory** — build: a file-based memory the agent reads and writes across sessions · source: Claude memory tool docs
- [x] `skills` **(m) Skills** — build: a skill folder with instructions and a script, loaded only when relevant · source: Anthropic Agent Skills docs
- [x] `hooks` **(m) Hooks** — build: before-tool and after-tool hooks that block, log and format · source: Claude Code hooks docs
- [x] `subagents` **(m) Subagents** — build: a child agent with its own context that returns only a summary; measure the context saved · source: Claude Code subagents docs
- [x] `checkpoints-and-resuming` **Long-running 1: checkpoints and resuming** — build: save state after every step and resume a killed run · source: LangGraph persistence docs
- [x] `permissions` **Long-running 2: permissions** — build: allow, ask and deny rules for tools and paths · source: Claude Code permissions docs
- [x] `sandboxing` **(m) Long-running 3: sandboxing** — build: run agent-written code with no network and a read-only filesystem, in GitHub Actions · source: Claude Code sandboxing docs; Codex sandbox docs
- [x] `tracing-an-agent` **Long-running 4: tracing** — build: spans for every model and tool call, and a trace viewer for one run · source: OpenTelemetry GenAI semantic conventions
- [x] `computer-use` **(m) Computer use** — build: the screenshot, action, screenshot loop against a toy page · source: Anthropic computer use docs
- [x] `agent-to-agent-protocols` **(m) Agent-to-agent protocols** — build: two agents exchanging a task over A2A; what it adds beside MCP · source: A2A specification
- [x] `coding-agents-specs-and-tests` **(m) Coding agents at work 1: specs and tests as guard rails** — build: write a spec and a failing test first, then let an agent implement · source: Claude Code best practices
- [x] `coding-agents-reviewing` **(m) Coding agents at work 2: reviewing their code** — build: review five agent diffs with planted bugs · source: Claude Code docs
- [x] `coding-agents-in-parallel` **(m) Coding agents at work 3: several at once, and where they fail** — build: worktrees, task splitting and a list of failure patterns to watch for · source: Claude Code docs; METR studies
- [x] `langgraph-state-nodes-edges` **(m) LangGraph 1: state, nodes, edges** — build: the from-scratch agent as a graph · source: LangGraph docs
- [x] `langgraph-checkpoints` **(m) LangGraph 2: checkpoints and time travel** — build: persist, resume and replay · source: LangGraph docs
- [x] `langgraph-human-approval` **(m) LangGraph 3: human approval** — build: interrupt before a tool and resume · source: LangGraph docs
- [x] `langsmith-tracing` **(m) LangGraph 4: tracing with LangSmith** — build: trace one run and find its slowest step · source: LangSmith docs
- [x] `agent-sdks-compared` **(m) One agent, three SDKs** — build: the same agent in the OpenAI Agents SDK, the Claude Agent SDK and one more framework · source: each SDK's docs
- [x] `the-framework-landscape` **(m) The framework landscape** — build: the same 20-line agent in two more frameworks and a dated comparison table of the rest, with how to judge a new one in an hour · source: each framework's docs
- [x] `system-design-agents` **System design: a support agent with tools** — build: your design, then a scoring guide · source: this module
- [x] `capstone-coding-agent` **Capstone: a coding agent that fixes a failing test** — build: read, search, edit and run tools, your own MCP server and your own compaction · source: SWE-bench (2023)
- [x] `project-assistant-gets-an-agent` **Project: the assistant becomes an agent** — build: the portfolio service, version 2: tools, approval and a trace · source: this module

## 11 · Evals — `11-evals`

- [x] `error-analysis-read-the-outputs` **Error analysis 1: read the outputs** — build: open-code 50 real traces with free-text notes · source: Shankar and Husain, Evals for AI Engineers (2026)
- [x] `error-analysis-name-and-count` **Error analysis 2: name, group and count** — build: turn notes into a failure taxonomy and a ranked bar chart; fix the biggest first · source: Shankar and Husain, Evals for AI Engineers (2026)
- [x] `golden-datasets` **Golden datasets** — build: a labelled set with coverage across features, scenarios and personas · source: Shankar and Husain, Evals for AI Engineers (2026)
- [x] `synthetic-eval-data` **Synthetic test inputs** — build: generate inputs along dimensions, and review them before trusting them · source: Shankar and Husain, Evals for AI Engineers (2026)
- [x] `code-checks-first` **Code checks before model checks** — build: ten assertions that catch real failures at no cost · source: Hamel Husain, Your AI product needs evals (2024)
- [x] `reference-metrics` **Reference metrics: exact match, BLEU, ROUGE, embedding similarity** — build: each from scratch, and three answers where each one misleads · source: Papineni et al., BLEU (2002); Lin, ROUGE (2004)
- [x] `llm-as-judge` **LLM as judge** — build: a binary judge prompt with a rubric and examples · source: Zheng et al., Judging LLM-as-a-Judge (2023)
- [x] `does-the-judge-agree` **Does the judge agree with a human?** — build: true-positive and true-negative rates and Cohen's kappa against your own labels; correct the pass rate for judge error · source: Shankar and Husain, Evals for AI Engineers (2026)
- [x] `a-review-interface` **A review interface for your traces** — build: a one-file viewer that shows one trace at a time with keyboard labels, because spreadsheets stop people reading · source: Shankar and Husain, Evals for AI Engineers (2026)
- [x] `just-enough-statistics` **Just enough statistics for evals** — build: mean, variance, a binomial by simulation, and a standard error you can compute by hand · source: Miller, Adding Error Bars to Evals (2024)
- [x] `sample-size-and-confidence` **Trusting the number 1: sample size and confidence intervals** — build: a bootstrap and a Wilson interval; how many examples you need to see a 5-point change · source: Miller, Adding Error Bars to Evals (2024)
- [x] `repeated-runs` **Trusting the number 2: repeated runs, pass@k and pass^k** — build: run one task ten times; compute both and see why they tell opposite stories · source: Yao et al., τ-bench (2024)
- [x] `comparing-two-versions` **Trusting the number 3: is B really better than A?** — build: a paired comparison with a sign test and a paired bootstrap · source: Miller, Adding Error Bars to Evals (2024)
- [x] `agent-evals-final-result` **Agents 1: the final result** — build: grade end state with a checker, not the transcript · source: SWE-bench (2023); τ-bench (2024)
- [x] `agent-evals-path-and-tools` **Agents 2: the path and the tools** — build: check tool choice, arguments, order and wasted steps · source: Anthropic, Demystifying evals for AI agents (2026)
- [x] `multi-turn-evals` **Conversations: multi-turn sessions** — build: a simulated user and a session-level grader · source: τ-bench (2024)
- [x] `regression-gates-in-ci` **Evals in the workflow 1: regression gates in CI** — build: a GitHub Actions job that fails a pull request when the pass rate drops · source: GitHub Actions docs
- [x] `online-evals-and-ab-tests` **Evals in the workflow 2: online checks and A/B tests** — build: sample production traffic, judge it, and analyse an A/B test · source: Kohavi et al., Trustworthy Online Controlled Experiments (2020)
- [x] `public-benchmarks` **(m) Public benchmarks: what they measure** — build: run five items from three benchmarks by hand and read what a score means · source: SWE-bench; METR time-horizon reports
- [x] `arenas-and-elo` **(m) Arenas and Elo** — build: Elo from pairwise votes, by hand, and what an arena rank can and cannot tell you · source: Chiang et al., Chatbot Arena (2024)
- [x] `why-benchmarks-break` **(m) Why benchmarks saturate and leak** — build: test a model for memorised benchmark items · source: SWE-bench Verified (2024) and later analyses
- [x] `system-design-evals` **System design: an eval pipeline** — build: your design, then a scoring guide · source: this module
- [x] `project-assistant-eval-suite` **Project: the assistant gets an eval suite** — build: the portfolio service, version 3: error analysis, checks, a validated judge and a CI gate · source: this module

## 12 · Running AI in production — `12-production`

- [x] `ai-system-design` **Design 1: requirements and data flow** — build: a one-page design for the assistant: users, flows, failure modes · source: Chip Huyen, AI Engineering ch. 10 (2025)
- [x] `estimating-cost-and-latency` **Design 2: estimate cost and latency before building** — build: a back-of-envelope calculator from requests, tokens and model prices · source: vendor pricing pages
- [x] `build-or-buy` **(m) Design 3: build or buy, API or self-hosted** — build: a break-even calculator between an API and a rented GPU · source: vLLM docs; cloud GPU pricing
- [x] `a-containerised-api` **Ship 1: a containerised API** — build: a FastAPI service with a Dockerfile, built and run in GitHub Actions · source: FastAPI docs; Docker docs
- [x] `streaming-and-background-jobs` **Ship 2: streaming and background jobs** — build: a streaming endpoint and a queue with a worker for long tasks · source: FastAPI docs
- [x] `versioning-prompts-and-models` **Ship 3: prompt and model versioning** — build: pin model ids, version prompts, and log both on every request · source: vendor model deprecation pages
- [x] `migrating-to-a-new-model` **(m) Ship 3b: migrating to a new model** — build: a migration runbook: rerun evals, fix prompt regressions, canary, and what to do on a deprecation date · source: vendor deprecation and migration guides
- [x] `cicd-canary-and-rollback` **Ship 4: CI/CD, canary release and rollback** — build: a pipeline that runs evals, ships to 5% and rolls back on a bad metric · source: Google SRE Workbook, canarying releases
- [x] `measuring-latency` **Measure 1: time to first token, tokens per second, percentiles** — build: instrument a client and compute p50, p95 and p99 · source: vLLM metrics docs
- [x] `cost-per-successful-task` **Measure 2: cost per request and per successful task** — build: a cost ledger joined with eval results · source: this module's own measurements
- [x] `load-testing` **Measure 3: load testing** — build: ramp concurrency against a fake and a real endpoint and find the knee · source: Locust docs
- [x] `rate-limits-and-timeouts` **Survive 1: rate limits, timeouts and retries** — build: a token-bucket limiter, deadlines and retry budgets · source: Google SRE Book, Handling Overload
- [x] `fallbacks-and-outages` **Survive 2: provider outages and fallbacks** — build: a fallback chain with a circuit breaker; switch a provider off and watch the route change · source: provider status-page postmortems
- [x] `a-model-gateway` **(m) Survive 3: a model gateway** — build: one internal endpoint for all providers with keys, budgets, logging and routing · source: LiteLLM docs
- [x] `budgets-and-graceful-failure` **Survive 4: budgets and graceful failure** — build: per-user and per-feature budgets, and what the product does when they run out · source: Chip Huyen, AI Engineering ch. 10 (2025)
- [x] `routing-cheap-and-strong` **Save 1: routing between cheap and strong models** — build: a router with an escalation rule, scored on quality kept and money saved · source: Ong et al., RouteLLM (2024)
- [x] `prompt-and-semantic-caching` **(m) Save 2: prompt caching and semantic caching** — build: order a prompt for cache hits; a semantic cache with a threshold and its false-hit rate · source: Anthropic and OpenAI prompt caching docs
- [x] `batching-for-cost` **Save 3: batching** — build: move offline work to a batch API and compute the saving · source: vendor batch API docs
- [x] `traces` **Observe 1: traces** — build: OpenTelemetry spans for a request through retrieval, model and tools · source: OpenTelemetry GenAI semantic conventions
- [x] `quality-monitoring-and-drift` **Observe 2: quality monitoring and drift** — build: a daily judged sample, input drift detection and a dashboard · source: DataTalksClub MLOps Zoomcamp, monitoring
- [x] `alerts-worth-waking-for` **Observe 3: alerts worth waking up for** — build: service-level objectives for an AI service and three alerts that pass the 3 a.m. test · source: Google SRE Workbook, alerting on SLOs
- [x] `the-feedback-loop` **Learn: edits, ratings and silent failures become evals and training data** — build: a pipeline from production logs to new eval cases · source: Shankar and Husain, Evals for AI Engineers (2026)
- [x] `gpu-serving-and-autoscaling` **(m) Scale 1: GPU serving and autoscaling** — build: an autoscaling policy on queue depth and tokens per second, simulated · source: vLLM production docs
- [x] `queues-serverless-and-always-on` **Scale 2: queues, serverless against always-on** — build: a cost and cold-start model for both · source: cloud provider docs
- [x] `kubernetes-for-model-servers` **(m) Scale 3: Kubernetes basics for model servers** — build: a deployment, a service and a GPU node pool manifest, explained line by line · source: Kubernetes docs; vLLM production stack
- [x] `red-teaming-your-app` **Protect 1: red team your own app** — build: an attack list, a runner and a score · source: OWASP Top 10 for LLM Applications
- [x] `prompt-injection-and-tool-poisoning` **(m) Protect 2: prompt injection, tool poisoning and the agentic top 10** — build: three working attacks on your agent and the defence for each · source: OWASP Top 10 for Agentic Applications
- [x] `guardrails-and-personal-data` **Protect 3: guardrails and personal data** — build: input and output filters, PII redaction, and their false-positive cost · source: Chip Huyen, AI Engineering ch. 10 (2025)
- [x] `bias-and-fairness` **Protect 3b: bias and fairness** — build: measure a classifier's error rates across groups and see why the fairness definitions cannot all hold at once · source: Barocas, Hardt and Narayanan, Fairness and Machine Learning (2023)
- [x] `licences-and-regulation` **(m) Protect 4: model and data licences; rules in India, the EU and the US** — build: a compliance checklist for the assistant · source: EU AI Act; India DPDP Act and AI governance guidelines; NIST AI RMF
- [x] `incident-drill` **Break it on purpose** — build: diagnose a broken service (cost spike, quality drop or outage) from its traces and write the postmortem · source: Google SRE Book, postmortem culture
- [x] `working-on-an-ai-team` **Working on an AI team** — build: the roles, the project lifecycle, why AI projects fail, and a weekly rhythm built around error analysis · source: Chip Huyen, AI Engineering ch. 1 (2025); Full Stack Deep Learning (2022)
- [x] `the-ai-engineer-interview` **The AI engineer interview** — build: a mock loop: implement top-p and attention from memory, debug a trace, design an eval, defend a design · source: this course
- [x] `system-design-production` **System design: a multi-tenant AI gateway** — build: your design, then a scoring guide · source: this module
- [x] `project-assistant-in-production` **Project: the assistant in production** — build: the portfolio service, version 4: deployed, monitored, with a cost and latency report and a postmortem · source: this module

## 13 · Inside Claude and Codex — `13-inside-claude-codex`

- [x] `one-prompt-end-to-end` **(m) One prompt, end to end** — build: a traced run showing tokens, context assembly, caching, tool calls and the final answer · source: OpenAI, Unrolling the Codex agent loop (2026)
- [x] `how-context-is-assembled` **(m) How the context is assembled** — build: reconstruct the request a coding agent sends: system prompt, tools, project instructions, history · source: openai/codex repository; Claude Code docs
- [x] `caching-in-the-loop` **(m) Caching inside the loop** — build: measure cached against uncached tokens across ten turns and see what breaks the cache · source: prompt caching docs; Codex post (2026)
- [x] `tools-of-a-coding-agent` **(m) The tools of a coding agent** — build: compare the tool lists and edit formats of both agents · source: openai/codex repository; Claude Code docs
- [x] `compaction-in-claude-code-and-codex` **(m) Compaction in both** — build: trigger compaction in each and compare what survives · source: openai/codex repository; Claude Code docs
- [x] `sandbox-and-approvals-compared` **(m) Sandboxes and approvals compared** — build: a table of what each allows by default, verified by trying · source: both docs
- [x] `claude-code-against-codex` **(m) Claude Code against Codex CLI** — build: the same three tasks in both, with traces side by side · source: both docs
- [x] `other-harnesses` **(m) Other harnesses: Google's command-line agent and open-source agents** — build: run the same task in one more harness and map its loop, tools and context handling onto what you built · source: each project's repository and docs
- [x] `what-is-documented-and-what-is-not` **(m) What is documented, inferred and not public** — build: an evidence table for ten common claims about closed models · source: vendor docs and system cards

## 1 · Neural networks — `1-neural-networks`

- [x] `vectors-and-dot-products` **Vectors and dot products** — build: a vector as a list, length, and the dot product as "how much do these agree" · source: 3Blue1Brown, Essence of Linear Algebra
- [x] `matrices` **Matrices** — build: a matrix as a function that moves vectors; matrix multiply by hand and in NumPy; shapes · source: 3Blue1Brown, Essence of Linear Algebra
- [x] `probability` **Probability** — build: a distribution as a list that sums to 1; sampling; expected value; conditional probability by counting · source: Goodfellow et al., Deep Learning ch. 3 (2016)
- [x] `logarithms-and-exponents` **Logarithms and exponents** — build: why we add logs instead of multiplying probabilities; softmax from scratch and its overflow bug · source: Goodfellow et al., Deep Learning ch. 4 (2016)
- [x] `entropy-and-cross-entropy` **Entropy and cross-entropy** — build: surprise in bits; cross-entropy as the loss; KL divergence · source: Shannon (1948); Goodfellow ch. 3
- [x] `derivatives-by-nudging` **Derivatives by nudging numbers** — build: slope by finite difference; the chain rule on a two-step function · source: Karpathy, micrograd lecture (2022)
- [x] `backprop-build-micrograd-1` **Backpropagation 1: a value that remembers** — build: a `Value` class that records how it was made · source: Karpathy, micrograd (2020)
- [x] `backprop-build-micrograd-2` **Backpropagation 2: gradients flow back** — build: `backward()` with topological order, checked against nudging · source: Karpathy, micrograd (2020)
- [x] `a-neuron` **A neuron** — build: weights, bias and an activation, trained to act as AND and OR; why XOR fails · source: Karpathy, micrograd lecture (2022)
- [x] `an-mlp` **A multi-layer perceptron** — build: layers of neurons that learn XOR and a two-moons dataset · source: Karpathy, micrograd lecture (2022)
- [x] `loss-functions` **Loss** — build: mean squared error and cross-entropy, and what each punishes · source: Goodfellow ch. 6
- [x] `gradient-descent` **Gradient descent** — build: the update rule; a learning rate that is too small, right and too large; SGD and mini-batches · source: Goodfellow ch. 8
- [x] `overfitting-and-splits` **Overfitting, and train/validation/test splits** — build: fit noise on purpose, then catch it with a held-out set · source: Goodfellow ch. 5
- [x] `weight-initialisation` **Weight initialisation** — build: watch activations die or explode by layer, then fix them with Xavier and Kaiming · source: He et al. (2015); Karpathy, makemore part 3
- [x] `regularisation-and-dropout` **Dropout and weight decay** — build: both from scratch, and their effect on the train/validation gap · source: Srivastava et al., Dropout (2014)
- [x] `learning-rate-schedules` **Learning-rate schedules** — build: warmup and cosine decay; a learning-rate finder · source: Loshchilov and Hutter, SGDR (2016)
- [x] `gradient-clipping` **Gradient clipping** — build: an exploding gradient and the one line that contains it · source: Pascanu et al. (2013)
- [ ] `pytorch-tensors-and-shapes` **PyTorch 1: tensors and shapes** — build: the NumPy lessons again in PyTorch; view, reshape, broadcasting bugs (Colab) · source: PyTorch docs
- [ ] `pytorch-autograd` **PyTorch 2: autograd** — build: your micrograd examples in PyTorch, with matching gradients (Colab) · source: PyTorch autograd docs
- [ ] `pytorch-modules` **PyTorch 3: modules** — build: `nn.Module`, parameters and your MLP as a module (Colab) · source: PyTorch docs
- [ ] `pytorch-data-loaders` **PyTorch 4: datasets and data loaders** — build: a dataset class, batching and shuffling (Colab) · source: PyTorch data docs
- [ ] `pytorch-training-loop` **PyTorch 5: the training loop** — build: the five lines every loop has, with evaluation mode and logging (Colab) · source: PyTorch tutorials
- [ ] `pytorch-debugging` **PyTorch 6: debugging** — build: fix six planted bugs: shape, device, forgotten zero_grad, train/eval mode, detached graph, NaN (Colab) · source: Karpathy, A Recipe for Training Neural Networks (2019)
- [ ] `pytorch-saving-and-gpu` **PyTorch 7: saving, loading and using a GPU** — build: checkpoints, state dicts, device moves, mixed precision (Colab) · source: PyTorch docs
- [x] `linear-regression` **Classical ML 1: linear regression** — build: fit a line by gradient descent and by the closed form · source: Hastie et al., The Elements of Statistical Learning (2009)
- [x] `logistic-regression` **Classical ML 2: logistic regression** — build: a classifier from scratch; the decision boundary · source: ESL (2009)
- [x] `metrics-precision-recall` **Classical ML 3: precision, recall and the confusion matrix** — build: every metric from four counts; move the threshold; ROC and PR curves · source: scikit-learn metrics docs
- [x] `decision-trees` **Classical ML 4: decision trees** — build: a tree that splits on information gain · source: ESL (2009)
- [x] `gradient-boosting` **Classical ML 5: gradient boosting** — build: boosting from small trees; why it wins on tables · source: Chen and Guestrin, XGBoost (2016)
- [x] `clustering` **Classical ML 6: clustering** — build: k-means from scratch; choosing k · source: ESL (2009)
- [x] `dimensionality-reduction` **Classical ML 7: dimensionality reduction** — build: PCA from scratch; what t-SNE and UMAP plots can and cannot tell you · source: Wattenberg et al., How to Use t-SNE Effectively (2016)
- [x] `recommendation-systems` **Classical ML 8: recommendation systems** — build: matrix factorisation on a small ratings table; two-tower retrieval in outline · source: Koren et al., Matrix Factorization Techniques (2009)
- [x] `time-series` **Classical ML 9: time series** — build: a naive, a seasonal and a regression forecast, with a correct time-based split · source: Hyndman and Athanasopoulos, Forecasting: Principles and Practice
- [x] `anomaly-detection` **Classical ML 10: anomaly detection** — build: z-scores and an isolation forest on a metrics stream · source: Liu et al., Isolation Forest (2008)
- [x] `baseline-first` **When a simple baseline beats a neural network or an LLM** — build: three tasks, three approaches each, one honest table · source: Grinsztajn et al., Why do tree-based models still outperform deep learning on tabular data? (2022)
- [x] `project-digit-classifier` **Project: a classifier, trained and debugged** — build: an MLP on digits with a proper split, a learning curve and an error analysis · source: this module

## 2 · Language models — `2-language-models`

- [x] `bigram-model` **A bigram model** — build: count which character follows which, sample names, compute the loss · source: Karpathy, makemore part 1 (2022)
- [x] `tokenization-bpe` **Tokenization: build BPE** — build: a byte-pair-encoding tokenizer trained on your own text; compare English, Hindi, code and emoji · source: Sennrich et al. (2016); Karpathy, minbpe (2024)
- [x] `tokenizers-in-practice` **(m) Tokenizers in practice** — build: special tokens, regex pre-splitting, decoding errors; compare real tokenizers on the same text · source: tiktoken; Hugging Face tokenizers docs
- [x] `wordpiece-unigram-and-normalisation` **WordPiece, Unigram, normalisation and pre-tokenization** — build: the three subword algorithms on the same text, and what normalisation silently changes · source: Hugging Face LLM Course ch. 6; Kudo, Subword Regularization (2018)
- [x] `embeddings-from-scratch` **Embeddings and cosine similarity** — build: a lookup table of vectors, trained so that similar words land close · source: Mikolov et al., word2vec (2013)
- [ ] `mlp-language-model` **An MLP language model** — build: predict the next character from the last three through an embedding and a hidden layer · source: Bengio et al. (2003); Karpathy, makemore part 2
- [ ] `perplexity` **Perplexity** — build: the model's average surprise, computed by hand for a tiny example and then for your models · source: Jurafsky and Martin, Speech and Language Processing ch. 3
- [ ] `batchnorm-and-activations` **Activations, gradients and normalisation** — build: read activation histograms to diagnose a sick network · source: Karpathy, makemore part 3 (2022)
- [ ] `rnns-and-lstms` **RNNs and LSTMs, and the problem attention solved** — build: a character RNN in NumPy; watch the gradient vanish over distance · source: Hochreiter and Schmidhuber (1997); Bahdanau et al. (2014)
- [ ] `project-name-generator` **Project: a name generator with your tokenizer** — build: tokenizer, model, sampling and a perplexity report in one folder · source: this module

## 3 · The transformer — `3-transformer`

- [x] `attention-the-idea` **Attention: every token looks at the others** — build: weighted averages of earlier tokens, three ways, ending with the matrix trick · source: Karpathy, Let's build GPT (2023)
- [x] `self-attention` **Self-attention: queries, keys and values** — build: one attention head in NumPy with real numbers you can check · source: Vaswani et al., Attention Is All You Need (2017)
- [ ] `scaling-and-the-causal-mask` **Scaling by √d and the causal mask** — build: remove each and watch what breaks · source: Vaswani et al. (2017)
- [ ] `multi-head-attention` **Multiple heads** — build: split, attend, concatenate; inspect what different heads look at · source: Vaswani et al. (2017)
- [ ] `positional-encoding` **Position 1: why order is invisible, and sinusoidal and learned positions** — build: shuffle the input and see the same output; then fix it · source: Vaswani et al. (2017)
- [ ] `rope` **Position 2: RoPE** — build: rotate query and key pairs by position and verify the score depends only on distance · source: Su et al., RoFormer (2021)
- [ ] `residuals-and-layernorm` **Residual connections and normalisation** — build: stack 12 layers with and without them and compare gradients; pre-norm against post-norm; RMSNorm · source: He et al. (2015); Ba et al. (2016)
- [ ] `the-mlp-block` **The feed-forward block** — build: the per-token MLP, GELU and SwiGLU · source: Vaswani et al. (2017); Shazeer (2020)
- [ ] `assembling-a-gpt` **Assembling a GPT** — build: embeddings, blocks and the output head as one forward pass, with a shape printed at every step · source: Radford et al., GPT-2 (2019); Karpathy, nanoGPT
- [ ] `training-microgpt` **Training microgpt** — build: train your GPT on a small text in the browser and in Colab; read the loss curve · source: Karpathy, microgpt (2026)
- [ ] `generating-text` **Generating text from your GPT** — build: the sampling loop with your tokenizer, temperature and top-p · source: Karpathy, Let's build GPT (2023)
- [ ] `encoders-and-bert` **Encoders: BERT and masked language models** — build: flip the mask to see both directions; fill in a blank; when an encoder still beats a GPT · source: Devlin et al., BERT (2018)
- [ ] `encoder-decoder-and-beam-search` **Encoder-decoder, cross-attention and beam search** — build: add cross-attention to translate toy sequences; greedy against beam search · source: Vaswani et al. (2017); Sutskever et al. (2014)
- [ ] `reading-attention-is-all-you-need-1` **Reading the paper 1: the model** — build: match sections 1 to 3 and each equation and figure to code you wrote · source: Vaswani et al. (2017)
- [ ] `reading-attention-is-all-you-need-2` **Reading the paper 2: training, results, and what changed since** — build: a kept, changed, dropped table against a 2026 model · source: Vaswani et al. (2017); Raschka, LLM Architecture Gallery
- [ ] `project-microgpt` **Project: your GPT, from memory** — build: rebuild the whole model without looking at the solution · source: this module

## 4 · Modern architectures (moving) — `4-architectures`

- [ ] `why-attention-is-expensive` **(m) Why full attention is expensive** — build: count operations and memory as context grows; the quadratic wall · source: Vaswani et al. (2017)
- [ ] `grouped-query-attention` **(m) Grouped-query attention** — build: share keys and values across heads; measure the KV-cache saving · source: Ainslie et al., GQA (2023)
- [ ] `multi-head-latent-attention` **(m) Multi-head latent attention** — build: compress keys and values into a small latent and compare cache size with GQA · source: DeepSeek-V2 paper (2024)
- [ ] `sliding-window-and-sparse-attention` **(m) Sliding-window and sparse attention** — build: a local window mask and its receptive field over layers · source: Beltagy et al., Longformer (2020); Gemma 3 report
- [ ] `linear-attention` **(m) Linear attention and the delta rule** — build: attention as a running state updated per token; Gated DeltaNet in small · source: Yang et al., Gated Delta Networks (2024); Kimi Linear (2025)
- [ ] `state-space-layers` **(m) State-space layers: Mamba-2** — build: a selective state update and how it differs from attention · source: Dao and Gu, Mamba-2 (2024)
- [ ] `hybrids` **(m) Hybrid stacks** — build: mix linear and full-attention layers in your GPT and compare cost and loss · source: Raschka, LLM Architecture Gallery
- [ ] `mixture-of-experts` **(m) Mixture of experts** — build: a router and four expert MLPs; load balancing; why parameters and compute separate · source: Fedus et al., Switch Transformer (2021)
- [ ] `looped-transformers` **(m) Looped and recursive transformers** — build: reuse one block many times and compare with a deep stack · source: primary paper chosen on the day of writing
- [ ] `two-attention-variants-compared` **(m) Two attention variants, measured** — build: implement two variants and benchmark memory and time against context length · source: this lesson's own measurements
- [ ] `reading-a-model-config` **(m) Read a current model's config and draw it** — build: from a real `config.json` to an architecture diagram · source: a current open model's Hugging Face config
- [ ] `rebuild-a-current-open-model` **(m) Turn your GPT into a current open model** — build: apply the diffs one by one (RMSNorm, RoPE, SwiGLU, GQA) and load real weights (Colab) · source: Raschka, LLMs-from-scratch bonus material
- [ ] `project-architecture-card` **Project: an architecture card for a new model** — build: a one-page explanation of a model released this quarter · source: Raschka, LLM Architecture Gallery

## 5 · Training — `5-training`

- [ ] `look-at-the-data` **Dataset engineering 1: look at the data by hand** — build: sample, read and tag 100 rows; write down what is wrong · source: Chip Huyen, AI Engineering ch. 8 (2025)
- [ ] `dedupe-clean-filter` **Dataset engineering 2: remove duplicates, clean, filter** — build: exact and near-duplicate detection with MinHash, and quality filters · source: Stanford CS336 data lectures
- [ ] `format-and-coverage` **Dataset engineering 3: format and check coverage** — build: a coverage table over topics and lengths, and the gaps it shows · source: Chip Huyen, AI Engineering ch. 8 (2025)
- [ ] `test-set-leakage` **Dataset engineering 4: do not leak the test set** — build: find leakage between splits and measure how much it inflates the score · source: Chip Huyen, AI Engineering ch. 8 (2025)
- [ ] `data-sources-and-annotation` **Dataset engineering 5: sources and annotation** — build: an annotation guideline, two annotators and an agreement score; where training data comes from and what its licence allows · source: Chip Huyen, AI Engineering ch. 8 (2025); Stanford CS336 data lectures
- [ ] `synthetic-data` **Synthetic data** — build: generate, filter and verify training examples; measure diversity collapse · source: Chip Huyen, AI Engineering ch. 8 (2025)
- [ ] `the-hugging-face-stack` **(m) The Hugging Face stack** — build: Hub, Datasets, Transformers pipelines, a model card and a small demo (Colab) · source: Hugging Face LLM Course ch. 2 to 5 and 9
- [ ] `adamw` **AdamW** — build: momentum, RMS scaling and decoupled weight decay from scratch · source: Loshchilov and Hutter, AdamW (2017)
- [ ] `newer-optimizers` **(m) Newer optimizers: Muon** — build: orthogonalised updates on a small matrix and where Muon is used · source: Muon write-up and later papers
- [ ] `counting-flops-and-memory` **Counting FLOPs, parameters and memory** — build: account for every tensor in your GPT's forward and backward pass and predict its training time · source: Stanford CS336, resource accounting lecture (2026)
- [ ] `scaling-laws` **Scaling laws** — build: fit loss against parameters and data on your own small runs; what Chinchilla changed · source: Kaplan et al. (2020); Hoffmann et al., Chinchilla (2022)
- [ ] `the-pretraining-loop` **The pretraining loop at scale** — build: gradient accumulation, mixed precision, checkpointing and logging (Colab) · source: Karpathy, nanochat (2025)
- [ ] `experiment-tracking` **Experiment tracking and a model registry** — build: log runs, compare them and promote one, first with a CSV and then with a tracker (Colab) · source: MLflow docs; Weights & Biases docs
- [ ] `multi-gpu-training` **Multi-GPU training** — build: data-parallel training simulated with processes; what DDP and FSDP do · source: PyTorch distributed docs
- [ ] `sft` **Supervised fine-tuning** — build: fine-tune a small model on instruction pairs (Colab) · source: Ouyang et al., InstructGPT (2022)
- [ ] `fine-tune-an-encoder` **Fine-tune an encoder: classification, token tagging and extractive answers** — build: fine-tune a small BERT-style model for three task shapes and compare with prompting a large model (Colab) · source: Hugging Face LLM Course ch. 3 and 7
- [ ] `chat-templates-and-special-tokens` **Chat templates and special tokens** — build: render a conversation with three templates and see a mismatched template break a model · source: Hugging Face chat templates docs
- [ ] `should-you-fine-tune` **Should you fine-tune at all?** — build: a decision checklist run on three scenarios · source: Chip Huyen, AI Engineering ch. 7 (2025)
- [ ] `lora` **LoRA** — build: a low-rank adapter on a linear layer from scratch; count trainable parameters · source: Hu et al., LoRA (2021)
- [ ] `qlora` **QLoRA** — build: fine-tune a 4-bit model with adapters (Colab) · source: Dettmers et al., QLoRA (2023)
- [ ] `adapters-beyond-lora` **Other ways to adapt a model: freezing, soft prompts, merging** — build: freeze layers, train a soft prompt and merge two fine-tunes; compare with LoRA · source: Lester et al., Prompt Tuning (2021); Chip Huyen, AI Engineering ch. 7 (2025)
- [ ] `hosted-fine-tuning` **(m) Fine-tuning a hosted model, and fine-tuning for tool calls** — build: prepare a file, read a hosted job's metrics, and decide from the price whether it pays; OpenAI closed its self-serve fine-tuning on 15 December 2026, so use a vendor that still offers it on the day of writing and teach the closure as a lesson in depending on a hosted feature · source: vendor fine-tuning docs
- [ ] `distillation` **Distillation** — build: train a small student on a teacher's soft outputs · source: Hinton et al. (2015)
- [ ] `when-fine-tuning-hurts` **When fine-tuning makes the model worse** — build: cause catastrophic forgetting and overfitting on purpose, then detect both · source: Chip Huyen, AI Engineering ch. 7 (2025)
- [ ] `one-model-end-to-end` **One chat model, end to end** — build: follow a small model from tokenizer to pretraining, SFT and a chat UI, with the cost of each stage · source: Karpathy, nanochat (2025)
- [ ] `project-fine-tune-and-prove-it` **Project: fine-tune a small model and prove it helped** — build: data card, training run, before and after eval (Colab) · source: this module

## 6 · Post-training and reasoning (moving) — `6-post-training`

- [ ] `rl-rewards-and-policies` **RL basics 1: rewards and policies** — build: a multi-armed bandit solved by trial · source: Sutton and Barto, Reinforcement Learning (2018)
- [ ] `rl-a-small-game` **RL basics 2: a small game solved by code** — build: Q-learning on a grid world · source: Sutton and Barto (2018)
- [ ] `policy-gradients` **RL basics 3: policy gradients** — build: REINFORCE on the bandit and the grid, with a baseline · source: Williams (1992); Sutton and Barto ch. 13
- [ ] `rlhf` **(m) RLHF** — build: a reward model from pairwise preferences on toy text · source: Ouyang et al., InstructGPT (2022)
- [ ] `ppo` **(m) PPO** — build: the clipped objective on the grid world · source: Schulman et al., PPO (2017)
- [ ] `dpo` **(m) DPO** — build: the DPO loss from preference pairs, no reward model · source: Rafailov et al., DPO (2023)
- [ ] `rlaif-and-constitutions` **(m) RLAIF and constitutions** — build: use a model and a written principle to produce the preference labels; see where it drifts · source: Bai et al., Constitutional AI (2022)
- [ ] `reasoning-models` **(m) Reasoning models** — build: measure accuracy against thinking tokens on a puzzle set · source: DeepSeek-R1 (2025)
- [ ] `grpo` **(m) GRPO and its variants** — build: group-relative advantages on a toy task · source: DeepSeek-R1 (2025); DeepSeekMath (2024)
- [ ] `verifiable-rewards` **(m) Verifiable rewards** — build: reward functions for maths and code that run a checker · source: Hugging Face, How frontier models train on outcomes in 2026
- [ ] `rubric-rewards` **(m) Rubric rewards** — build: a rubric judge as a reward, and how it gets gamed · source: Hugging Face, How frontier models train on outcomes in 2026
- [ ] `on-policy-distillation` **(m) On-policy distillation** — build: a student corrected by a teacher on its own outputs · source: primary paper chosen on the day of writing
- [ ] `rl-environments` **(m) RL environments and agentic RL** — build: a small tool-use environment with a reset, a step and a reward · source: Hugging Face, How frontier models train on outcomes in 2026
- [ ] `reward-hacking` **(m) Detecting reward hacking** — build: an agent that passes the test without solving the task, and the checks that catch it · source: METR reports; Anthropic system cards
- [ ] `logs-to-training-data` **(m) Production logs become training data** — build: filter, label and format traces into a fine-tuning set · source: Sharon Zhou, Fine-tuning and RL for LLMs (2025)
- [ ] `good-enough-to-ship` **(m) Is the tuned model good enough to ship?** — build: a ship checklist: eval deltas, regressions, cost, rollback · source: Sharon Zhou, Fine-tuning and RL for LLMs (2025)
- [ ] `test-time-compute` **(m) Test-time compute** — build: self-consistency, best-of-n with a verifier, and the cost curve · source: Wang et al., Self-Consistency (2022)
- [ ] `project-train-a-reasoner` **Project: teach a small model one skill with rewards** — build: a GRPO run on a verifiable task (Colab) · source: Raschka, Build a Reasoning Model (From Scratch)

## 7 · Inference (moving) — `7-inference`

- [ ] `sampling-in-depth` **Sampling in depth** — build: top-k, top-p, min-p, repetition penalties and seeds; where each lives in a serving stack · source: Hugging Face generation docs
- [ ] `constrained-decoding` **Constrained decoding** — build: mask the logits so your GPT can only emit valid JSON; the cost and the quality trap · source: Willard and Louf, Outlines (2023); vendor structured output docs
- [ ] `prefill-and-decode` **Prefill and decode** — build: time both phases of your GPT and see why they scale differently · source: vLLM docs
- [ ] `kv-cache` **The KV cache** — build: add a KV cache to your GPT and run it beside the uncached version · source: Raschka, Understanding and Coding the KV Cache (2025)
- [ ] `prompt-caching` **(m) Prompt caching** — build: a prefix cache keyed by token ids; what breaks a hit; the price arithmetic · source: Anthropic and OpenAI prompt caching docs
- [ ] `gpu-basics` **GPU basics: memory and bandwidth** — build: a calculator for whether a model fits and how fast it can decode · source: vLLM docs; NVIDIA GPU specifications
- [ ] `quantization` **Quantization** — build: 8-bit and 4-bit weights from scratch; measure error and size · source: Jacob et al. (2018); GGUF docs
- [ ] `pruning-and-sparsity` **Pruning** — build: remove small weights from your GPT, measure loss against sparsity, and see why quantization won in practice · source: Han et al., Deep Compression (2015); Chip Huyen, AI Engineering ch. 9 (2025)
- [ ] `continuous-batching` **Continuous batching** — build: a scheduler simulator: static batches against continuous · source: Anyscale continuous batching post (2023); vLLM docs
- [ ] `paged-attention` **Paged attention** — build: a block allocator for KV memory and the fragmentation it removes · source: Kwon et al., vLLM (2023)
- [ ] `flash-attention` **FlashAttention** — build: attention computed in tiles with an online softmax, matching the naive result · source: Dao et al., FlashAttention (2022)
- [ ] `profiling-and-gpu-kernels` **Profiling, and what a GPU kernel is** — build: profile your GPT, find the hot spot, and read what a fused kernel replaces · source: Stanford CS336, kernels and Triton lecture (2026)
- [ ] `speculative-decoding` **Speculative decoding** — build: a small draft model, a large verifier and the accept/reject rule that keeps the output distribution exact · source: Leviathan et al. (2022)
- [ ] `prefill-decode-disaggregation` **(m) Prefill/decode disaggregation** — build: a two-pool simulator and when splitting helps · source: vLLM disaggregated serving guide
- [ ] `kv-offloading` **(m) KV offloading** — build: move cold cache blocks to cheaper storage and model the latency · source: vLLM and LMCache docs
- [ ] `running-models-locally` **(m) Running models on your own machine** — build: run a GGUF model and read its load log · source: llama.cpp and Ollama docs
- [ ] `phones-and-browsers` **(m) Models on phones and in the browser** — build: WebGPU inference in this page; memory limits · source: Transformers.js and WebLLM docs
- [ ] `serving-with-vllm` **(m) Serving an open model with vLLM** — build: start a server and call its OpenAI-compatible endpoint (Colab) · source: vLLM docs
- [ ] `load-testing-a-model-server` **(m) Load testing a model server** — build: throughput against latency curves at rising concurrency (Colab) · source: vLLM benchmarking docs
- [ ] `self-hosting-against-an-api` **(m) Self-hosting against an API: the cost** — build: cost per million tokens from GPU price and measured throughput · source: this lesson's own measurements
- [ ] `project-fast-gpt` **Project: your GPT, made fast** — build: KV cache, quantization and batching on your model, with a before and after report · source: this module

## 14 · Beyond text (moving) — `14-beyond-text`

- [ ] `convolutions` **CNNs** — build: a convolution by hand and a small CNN on digits · source: LeCun et al. (1998)
- [ ] `resnets-detection-segmentation` **ResNets, detection and segmentation** — build: a residual block; boxes, masks and IoU on toy images · source: He et al., ResNet (2015); Coursera Deep Learning Specialization course 4
- [ ] `vision-transformers` **Vision transformers** — build: cut an image into patches and feed your transformer · source: Dosovitskiy et al., ViT (2020)
- [ ] `clip` **CLIP** — build: contrastive loss on toy image-text pairs; zero-shot classification in the browser · source: Radford et al., CLIP (2021)
- [ ] `diffusion-build-a-tiny-one` **Diffusion 1: build a tiny one** — build: add noise, train a denoiser, sample 2-D points · source: Ho et al., DDPM (2020)
- [ ] `diffusion-guidance-and-latents` **(m) Diffusion 2: latents, guidance and flow matching** — build: classifier-free guidance on the toy model · source: Rombach et al., Latent Diffusion (2021); Lipman et al., Flow Matching (2022)
- [ ] `image-and-video-generation` **(m) Image and video generation today** — build: read a current model card and map it to the pieces above · source: current model cards
- [ ] `speech-recognition` **Speech 1: recognition** — build: audio to a spectrogram to text, with a small model in the browser · source: Radford et al., Whisper (2022)
- [ ] `speech-and-realtime-voice` **(m) Speech 2: synthesis and realtime voice** — build: a latency budget for a speech-to-speech turn · source: vendor realtime docs
- [ ] `multimodal-models` **(m) Multimodal models** — build: how image tokens enter a language model; count them · source: Liu et al., LLaVA (2023)
- [ ] `world-models` **(m) World models** — build: a tiny learned simulator of the grid world · source: Ha and Schmidhuber, World Models (2018); current papers
- [ ] `vision-language-action` **(m) Vision-language-action models for robots** — build: action tokens and a toy policy · source: RT-2 (2023); OpenVLA (2024)
- [ ] `project-image-search` **Project: search your photos by text** — build: CLIP embeddings and your vector index · source: this module

## 15 · Looking inside a model — `15-interpretability`

- [ ] `reading-activations-with-hooks` **Read activations with hooks** — build: capture every layer's output from your GPT and from a small open model · source: TransformerLens docs
- [ ] `logit-lens` **Logit lens** — build: decode the residual stream at every layer into tokens · source: nostalgebraist, logit lens (2020)
- [ ] `probing` **Probing: linear and sparse probes** — build: train a small classifier on activations to test whether a layer encodes a property, with the control that shows when a probe is fooling you · source: Hewitt and Liang, Designing and Interpreting Probes with Control Tasks (2019)
- [ ] `attention-heads` **Attention heads** — build: find a head that copies and one that tracks position · source: Elhage et al., A Mathematical Framework for Transformer Circuits (2021)
- [ ] `activation-patching` **Activation patching** — build: swap one activation between two runs to find where a fact lives · source: Meng et al., ROME (2022)
- [ ] `superposition` **Superposition** — build: a toy model that stores more features than it has dimensions · source: Elhage et al., Toy Models of Superposition (2022)
- [ ] `comparing-representations` **Comparing representations** — build: effective dimensionality and representational similarity between two layers and two models, and activation maximisation on your GPT · source: Kornblith et al., Similarity of Neural Network Representations Revisited (2019)
- [ ] `sparse-autoencoders` **Sparse autoencoders** — build: train an SAE on activations and read its features · source: Bricken et al., Towards Monosemanticity (2023)
- [ ] `attribution-graphs` **(m) Attribution graphs** — build: read a published graph and reproduce one edge on a small model · source: Anthropic, On the Biology of a Large Language Model (2025)
- [ ] `criticisms-of-interpretability` **(m) The criticisms** — build: test whether an SAE feature is causal or only correlated · source: published critiques chosen on the day of writing
- [ ] `project-find-a-circuit` **Project: find one circuit** — build: a short write-up with evidence · source: this module

## 16 · Frontier (moving) — `16-frontier`

- [ ] `how-to-read-a-paper` **How to read a paper** — build: three passes over one paper, a claims table and a reproduction plan · source: Keshav, How to Read a Paper (2007)
- [ ] `diffusion-language-models` **(m) Diffusion language models** — build: masked-token denoising on tiny text · source: primary papers chosen on the day of writing
- [ ] `latent-reasoning` **(m) Latent reasoning** — build: feed hidden states back instead of tokens on a toy task · source: Hao et al., Coconut (2024)
- [ ] `test-time-training` **(m) Test-time training** — build: a few gradient steps on the test input itself · source: Akyürek et al. (2024)
- [ ] `continual-learning` **(m) Continual learning** — build: measure forgetting across two tasks and try two fixes · source: primary papers chosen on the day of writing
- [ ] `agents-that-run-experiments` **(m) Agents that run ML experiments** — build: a loop that proposes a change, trains, reads the result and decides · source: Karpathy, autoresearch (2026)
- [ ] `agents-for-maths-and-science` **(m) Agents for maths and science** — build: a propose-and-verify loop against a proof checker or a numeric test · source: Berkeley Agentic AI MOOC (2025)
- [ ] `ai-safety-and-alignment` **(m) AI safety and alignment as a field** — build: run three published behavioural tests on a small model and read a system card critically · source: a current vendor system card; Berkeley Agentic AI MOOC (2025)
- [ ] `project-reproduce-a-result` **Project: reproduce one result from a new paper** — build: a small reproduction with an honest report · source: this module

---

## Reviews of this plan

See `PLAN-REVIEW.md` for the three reviews (beginner, working AI engineer, hiring manager) and what each changed.
