# Research: reference site (viewinter) and pinned library versions

Checked 24 Dec 2026, 23:30–23:55 UTC (25 Dec 2026, about 05:00–05:25 IST). Every version, date and URL below was read from a live page or API in that window; nothing is from memory.

How things were checked:

- **HTTP status**: `curl -sI` on every CDN URL listed. Final pass at 2026-12-24T23:51:57Z: 58 URLs returned 200, 4 Hugging Face model URLs returned 302 (redirect to their file CDN, which then returns 200).
- **Real browser**: Chrome 152 (T3's built-in browser) on `https://example.com`, a page with no cross-origin isolation, like GitHub Pages. Items marked **browser-verified** ran there.
- **Nothing was installed, built or tested locally.**

---

## Part A — viewinter (https://flow6979.github.io/viewinter/)

### What was opened

| What | How | Date shown |
|---|---|---|
| Home page `/viewinter/` | curl (HTML shell) and rendered in browser | `last-modified: Thu, 24 Dec 2026 10:49:11 GMT` |
| `/viewinter/ai/14-how-llms-work` | rendered in browser; markdown source read | same deploy |
| `/viewinter/agents/lab/react` | rendered in browser; component source read | same deploy |
| MCP lesson `/ai/07-tools-mcp-a2a`, RAG `/rag/01-what-is-rag`, LangGraph `/ai/02-langgraph-core`, vector DB `/ai/31-vector-databases` and `/db/11-vector` | markdown source only (not rendered) | repo `pushed_at` 2026-12-07 |
| Source repo https://github.com/flow6979/viewinter (public, no licence file) | tarball of `main` | created 2026-10-02, pushed 2026-12-07 |
| Lab bundle `/viewinter/handbook/meta.json` | curl | `builtAt` 2026-12-24T10:48:40Z, commit `eb2cbc1` |

Direct `curl` of a lesson path returns HTTP 404 with the app shell as the body: the site is a single-page app and GitHub Pages serves `404.html` (a copy of `index.html`) for deep links. The pages still load in a browser.

The repo has no licence, so it is all-rights-reserved by default. Ideas only, as you said.

### What it is

An interview-prep site in Hinglish and English: system design, LLD, Java, databases, CS, behavioural, DSA, RAG and "Agentic AI". It is **not** a no-build site: Vite 8 + React 19 + TypeScript, one 10.4 MB main JS chunk (all markdown is bundled in), deployed by a GitHub Actions workflow. A daily cron rebuilds it.

Stack read from `web/package.json`: `react-markdown` + `remark-gfm`, `mermaid ^12`, `highlight.js ^11.12`, CodeMirror 6 (DSA judge and mock-interview editor only), `pyodide ^314.0.7`, Firebase (login, notes), Excalidraw (whiteboard), `pdfjs-dist`.

### 1. Full topic list

The home dashboard reports 177 pages and 1,263 checklist items. Sidebar sections, in order: HLD · System design, LLD, Java, Databases, CS fundamentals, Behavioral, DSA · C++, RAG, Agentic AI.

**HLD topics (26)**: Interview Framework; Scaling Basics; SQL vs NoSQL; Indexing & Replication; Sharding & Consistent Hashing; Caching; CAP & Consistency; Message Queues & Kafka; Real-time Communication; Locks & Contention; Idempotency & Retries; Rate Limiting; Blob Storage & CDN; Geospatial Indexing; Search & Indexing; Counting & Top-K; Distributed Transactions; Unique ID Generation; Fan-out (Push vs Pull); API Design; Reliability & Observability; Numbers Cheatsheet; Red Flags; Microservices Patterns; CQRS & Event Sourcing; Consensus & Leader Election.

**HLD design questions (27)**: URL Shortener; Rate Limiter; News Feed; WhatsApp / Messenger; BookMyShow / Ticketmaster; Uber / Ola; YouTube / Netflix; Dropbox / Google Drive; Notification System; Typeahead; Payment System; Web Crawler; Instagram; Food Delivery; Flash Sale; Real-time Leaderboard; Ad Click Aggregator; Distributed Job Scheduler; Google Docs; Distributed Key-Value Store; Nearby Places; ChatGPT-style LLM Chat App; Recommendation System; E-commerce Inventory & Orders; Discord / Slack; Distributed Logging & Monitoring; Bike / Scooter Rental.

**LLD (5)**: OOP Basics; SOLID Principles; Creational Patterns; Structural Patterns; Behavioral Patterns.

**LLD problems (9)**: Parking Lot; Elevator System; Vending Machine; Splitwise; BookMyShow LLD; LRU Cache; Snake & Ladder; ATM; Bike Rental System.

**Java (15)**: Basics; Strings; Arrays; OOP in Java; Collections Framework; ArrayList & LinkedList; HashMap, TreeMap & Sets; Queue, Deque & PriorityQueue; Generics; Exceptions; JVM & Memory; Lambdas & Streams; Modern Java 8–21; Concurrency; Rapid-fire Q&A.

**Databases (16)**: Choosing a Database; Relational (PostgreSQL & MySQL); Transactions & ACID; Indexes; Key-Value (Redis & DynamoDB); Document (MongoDB & Firestore); Wide-column (Cassandra & ScyllaDB); Search (Elasticsearch); Time-series; Graph; Vector Databases; Columnar / OLAP; NewSQL; Scaling Databases; Object Storage (S3); Rapid-fire Q&A.

**CS fundamentals (8)**: How the Internet Works; TCP vs UDP; HTTP, HTTPS & HTTP/2/3; DNS; TLS & Certificates; Processes & Threads; Memory Management; Synchronization & Deadlocks.

**Behavioral (5)**: STAR Method; Tell Me About Yourself; Common Questions; Amazon LPs & Company Values; Story Bank & Questions to Ask.

**DSA in C++ (16)**: C++ Basics; C++ OOP; STL; Patterns Cheatsheet; Arrays, Hashing & Prefix Sums; Two Pointers & Sliding Window; Binary Search; Greedy & Intervals; Stack, Queue & Monotonic; Recursion & Backtracking; Trees; Heaps & Priority Queue; Graphs; DSU; Dynamic Programming; DP on Trees & Graphs. Plus 75 judged practice problems.

**RAG (10)**, 7–10 min each: What is RAG; Semantic Search; Chunking; Hybrid Search; Reranking; PageIndex; Advanced Retrieval; RAG Evaluation; Production RAG API; RAG Interview Q&A.

**Agentic AI concept pages (33)**, with the site's own reading-time estimate:

| # | Title | Min | Words |
|---|---|---|---|
| 00 | Start Here | 6 | 1,166 |
| 01 | Agent Foundations | 32 | 6,620 |
| 02 | LangGraph Core | 38 | 7,361 |
| 03 | Workflow Patterns | 30 | 7,046 |
| 04 | Agent & Multi-agent Patterns | 35 | 6,653 |
| 05 | Memory & Context | 32 | 6,067 |
| 06 | Data & Retrieval for Agents | 32 | 5,812 |
| 07 | Tools, MCP & A2A | 45 | 8,865 |
| 08 | Guardrails & Safety | 34 | 7,407 |
| 09 | Evals for Agents | 36 | 7,345 |
| 10 | AI Observability | 32 | 6,539 |
| 11 | Cost & Latency | 30 | 8,059 |
| 12 | Agents in Production | 34 | 7,755 |
| 13 | Agentic AI Interview Prep | 35 | 5,706 |
| 14 | How LLMs Work | 50 | 11,066 |
| 15 | Inference and Serving | 45 | 10,014 |
| 16 | Fine-tuning and Post-training | 40 | 9,563 |
| 17 | Structured Outputs and Prompt Optimization | 38 | 8,391 |
| 18 | Multimodal and Voice Agents | 34 | 9,312 |
| 19 | Agent Frameworks and Tooling | 38 | 8,648 |
| 20 | LLM Security and Governance | 40 | 9,073 |
| 21 | LLMOps | 40 | 8,905 |
| 22 | LLM Engineer Interview Prep | 55 | 9,325 |
| 23 | LangChain | 40 | 8,628 |
| 24 | LlamaIndex | 40 | 8,950 |
| 25 | CrewAI | 40 | 8,117 |
| 26 | AutoGen and Microsoft Agent Framework | 42 | 8,761 |
| 27 | OpenAI Agents SDK | 40 | 9,284 |
| 28 | Google ADK | 42 | 8,802 |
| 29 | Claude Agent SDK | 42 | 9,764 |
| 30 | DSPy and Pydantic AI | 40 | 7,841 |
| 31 | Vector Databases in Practice | 50 | 10,488 |
| 32 | Vector Search in Postgres and Other Databases | 45 | 10,612 |

**Agentic AI labs (7 pages, code runs in Pyodide)**: topic map; ReAct lab; RAG lab (PDF chat); Web research lab; Multi-agent lab; MCP & A2A lab; Production agent lab. Behind them is a second repo (`flow6979/agentic-ai-handbook`, 401 files bundled as an 844 KB zip) with these runnable projects:

- 01 Production agent: support desk
- 02 Agentic architectures: workflows vs agents, prompt chaining, routing, parallelization, ReAct, plan-and-execute, reflection, evaluator-optimizer, orchestrator-workers, ReWOO, tree of thoughts, human-in-the-loop, memory
- 03 Web agents: API tools, web search, page reader, deep research agent, browser automation concepts
- 04 RAG: basics, PDF chat, hybrid search + rerank, vector store persistence, agentic RAG, evaluation
- 05 Agent communication: direct messages, agent-as-tool, handoffs, shared blackboard, event bus, HTTP agent services, MCP, A2A
- 06 Multi-agent: role design, sequential crew, supervisor team, hierarchical teams, group chat, debate & judge, swarm handoffs

**Other features**: AI mock-interview room (voice, camera, whiteboard, via the user's Gemini key), MCQ quiz bank, study planner, spaced-repetition review, lists, resume review, company prep.

### 2. How a lesson page is built

Each lesson is one markdown file with YAML frontmatter (`title`, `order`, `time`). The app wraps it in this chrome (seen rendered on How LLMs Work):

1. Sub-tab strip linking every page in the section (33 tabs for Agentic AI).
2. Eyebrow line: section name and reading time ("Agentic AI · 50 min").
3. Reading-mode switch with three modes: full page, revision (only starred sections) and quick look (a separate short cheat-sheet file, 440 words for this lesson).
4. Collapsible "On this page" list (17 sections, 7 starred).
5. The body.
6. An "explain it back" box: you type or dictate your own explanation and Gemini grades it against the page (score, hits, misses, one tip). Needs the reader's own Gemini key.
7. A checklist of "I can explain…" items pulled out of the markdown and stored as progress.
8. Previous / next links.

The body follows a fixed template:

- One paragraph on why the topic matters.
- A list of interview questions you will be able to answer afterwards.
- A glossary table of terms, placed before they are used.
- A "big picture" paragraph and one flowchart of the whole pipeline.
- Then 13 or so sections, each with the same six labelled parts: a one-line definition, why it exists, an everyday analogy, numbered steps with a small worked example (often with real numbers in a table), a diagram with a one-sentence caption, then an interview tip and a common mistake.
- Interview questions, "read next" links, checklist.

How LLMs Work measured in the browser: 10,328 words, 17 H2 sections, 19 diagrams, 12 tables, 3 code blocks, 0 canvases. The only inputs are the checklist checkboxes. The 3 Python snippets are display-only with a Copy button; they do not run.

A lab page (ReAct) has four tabs: Learn (a concepts markdown file), Run, Code (the real Python source) and Tinker (toggle max steps, break the tool docstring, make the tool fail once, then compare to a baseline). Run is three columns: a five-box loop diagram, a question box with sample chips and a Run/Stop button, and a live trace with call, token and time counters.

### 3. Animations and diagrams

**All diagrams are Mermaid, rendered to inline SVG.** No canvas, no hand-drawn SVG, no animation library. Across the 43 AI and RAG lessons there are 502 diagrams: 430 flowcharts, 65 sequence diagrams, 7 state diagrams. 288 of them mark nodes with two classes, "hot" (filled) and "dim" (dashed), which the app restyles per theme.

**The animation is one generic player** (`web/src/components/diagramPlayer.ts`, about 150 lines) applied to every flowchart and sequence diagram:

- It dims every edge and node to 14% opacity, then walks the edges in the order they were written in the Mermaid source.
- For each edge it lights the source node, moves a small dot along the path (`getPointAtLength` in a `requestAnimationFrame` loop, 750 ms per edge), then lights the target.
- For sequence diagrams it reveals messages top to bottom.
- It loops forever, starts only when the diagram is 30% in view (`IntersectionObserver`), pauses on click, and starts paused under `prefers-reduced-motion`.
- It only toggles CSS classes plus one overlay `<circle>`, so stopping restores the static diagram.

The lab "flow diagrams" are plain HTML boxes in a column with CSS transitions. The current box is chosen from the last event the Python run emitted.

**What helps understanding:**

- Sequence diagrams played message by message (the MCP walk-through, RAG request paths). Order is the whole point, and the player reveals it one step at a time.
- Linear pipelines (text → tokens → embeddings → layers → logits → sampling). Edge order matches the real order.
- The lab loop boxes lighting up from real run events, next to the trace. This ties the picture to what the code did.
- Hot/dim node styling in static diagrams (kept vs dropped tokens in the top-p diagram). It works without motion.
- Small worked examples with real numbers beside the diagram (the temperature table).

**What is decoration:**

- The same player on comparison trees, taxonomies and architecture maps. The dot follows source-line order, which there means nothing, so it suggests a sequence that does not exist.
- Everything autoplaying. On How LLMs Work, 19 diagrams are playable and each starts when scrolled to.
- The reader cannot change anything. No diagram responds to input: you cannot type a sentence and watch it tokenize, or drag a temperature slider. The numbers are fixed in the prose.

### 4. Weaknesses

**Very long reads.** The 33 Agentic AI pages total 268,280 words and 1,252 minutes (about 21 hours) by the site's own estimates; most are 30–55 minutes. The quick-look and revision modes exist because the full pages are too long to revisit. AI pages render as one flat scroll; only HLD pages get collapsible sections.

**Text-first, no doing in concept lessons.** No runnable code, no exercises with checking, no prediction prompts. The only active step is the Gemini-graded "explain it back", which needs an API key.

**Labs are scripted by default.** Without a key the lab runs in "Offline demo" mode, and the page itself says the answers are pre-written, so changing the question does not change the answer (seen live on the ReAct lab). The Python code does really run in Pyodide and the trace is real, but the model replies are canned. Real runs need the reader's own Gemini, Groq, OpenAI or Anthropic key, called straight from the browser. The offline RAG lab uses a local hashing embedder that matches words only, so it cannot show semantic search.

**The reader never edits code.** Tinker offers preset toggles, not an editor. (CodeMirror is used only in the DSA judge and the mock-interview room.)

**Out-of-date MCP content.** Yes, the MCP lesson still teaches the handshake:

- The lesson walk-through opens with step 1, an `initialize` request with `protocolVersion: "2025-06-18"`, followed by `notifications/initialized`. Its sequence diagram and its one-picture recap repeat it.
- The MCP lab text says `initialize` negotiates version `2025-11-25` and uses "mcp SDK 2.2".
- The current MCP spec is **2026-07-28** (https://modelcontextprotocol.io/specification/versioning, opened today). Its changelog (https://modelcontextprotocol.io/specification/2026-07-28/changelog) lists as major changes:
  - The `initialize` / `notifications/initialized` handshake is removed; MCP is stateless. Every request carries protocol version and client capabilities in `_meta`.
  - New required `server/discover` RPC.
  - Protocol-level sessions and the `Mcp-Session-Id` header are removed.
  - `ping`, `logging/setLevel` and `resources/subscribe` are removed (`subscriptions/listen` replaces the last).
  - Server-initiated requests are replaced by multi round-trip requests (`resultType: "input_required"`).
  - Roots, Sampling and Logging are deprecated. Dynamic Client Registration is deprecated in favour of Client ID Metadata Documents.
- The lesson has none of this: zero mentions of `server/discover`, `2026-07-28` or stateless operation, and it still presents Sampling and Roots as current primitives.
- Still correct in the lesson: stdio vs Streamable HTTP, and HTTP+SSE being deprecated.

**Other staleness risks.** Model ids are hard-coded in the lab provider list (`gemini-3.8-flash`, `llama-3.3-70b-versatile`, `gpt-4o-mini`, `claude-sonnet-5`, `text-embedding-004`); I did not check which are still current. Seven framework pages (LangChain, LlamaIndex, CrewAI, AutoGen, OpenAI Agents SDK, Google ADK, Claude Agent SDK) are 8,000–9,800 words each of API detail, which ages fastest.

**No maths rendering.** The app ships no maths renderer; a helper rewrites common LaTeX into Unicode. Softmax and attention are shown as inline text and worked arithmetic.

**Heavy first load.** 10.4 MB main JS (uncompressed) before any lesson shows, because every lesson is bundled.

**Interview framing throughout.** Each section ends with an interview tip and the pages are built around "what to say". Good for its audience, but it teaches answers more than it builds intuition.

### Ideas worth taking (not content)

- Glossary before first use, and a one-diagram "big picture" up front.
- One worked example with real numbers per concept.
- A step-through player for sequences and pipelines only, with the reader controlling the step.
- Lab layout of concept diagram + controls + live trace, with the active box driven by real events.
- A "break it" tab with a baseline to compare against.
- Three reading depths, and a checklist of "I can explain" items.
- Stop button implemented as terminate-and-recreate the worker (they do exactly this; see B1).

---

## Part B — versions and CDN URLs

Every URL in this part returned HTTP 200 to `curl -sI` at 2026-12-24T23:51:57Z, except the Hugging Face model files, which return 302 and then 200.

### Summary

| # | Library | Version | Released | Verified in browser |
|---|---|---|---|---|
| 1 | Pyodide | 314.0.8 | 2026-11-13 | yes |
| 2 | `@huggingface/transformers` | 4.3.2 | 2026-10-27 | yes |
| 3 | marked | 18.4.4 | 2026-12-22 | yes |
| 3 | markdown-it (alternative) | 15.2.1 | 2026-12-23 | yes |
| 3 | DOMPurify (needed with either) | 3.5.2 | 2026-12-20 | yes |
| 4 | highlight.js (`@highlightjs/cdn-assets`) | 11.13.0 | 2026-12-15 | yes |
| 4 | CodeMirror 6 (`codemirror` meta package) | 6.0.2 | 2025-06-19 | yes, via esm.sh import map only |
| 5 | gpt-tokenizer | 4.1.2 | 2026-11-10 | yes |
| 5 | js-tiktoken (alternative) | 1.0.21 | 2025-08-09 | yes |
| 6 | Kalam via `@fontsource/kalam` | 5.3.1 | 2026-12-06 | yes |
| 7 | KaTeX | 0.19.1 | 2026-10-23 | yes |

Release dates are from the npm registry (`https://registry.npmjs.org/<package>`), cross-checked against GitHub releases where noted.

**Very recent releases.** marked 18.4.4 is 3 days old, markdown-it 15.2.1 is 2 days old, `@codemirror/view` 6.44.5 is 1 day old, highlight.js 11.13.0 is 10 days old. If you would rather not pin something that new, the previous versions are marked 18.4.2 (2026-12-15), markdown-it 15.0.0 (2026-07-30), highlight.js 11.12.0 (2026-08-12); I did not URL-check those. Since the site is static, copying the pinned files into the repo removes the runtime dependency on any CDN.

### 1. Pyodide 314.0.8

- **Docs opened**: https://pyodide.org/en/stable/usage/quickstart.html (page title "Version 314.0.8"), https://pyodide.org/en/stable/usage/webworker.html, https://pyodide.org/en/stable/usage/keyboard-interrupts.html, https://pyodide.org/en/stable/usage/loading-packages.html
- **Release**: https://github.com/pyodide/pyodide/releases/tag/314.0.8, published 2026-11-13. The version number now tracks Python: 314.x ships Python 3.14.2. `315.0.0a3` (2026-12-02) is a pre-release; do not use it.
- **URLs**:
  - `https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs` (ES module, 17.8 KB)
  - `https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.js` (classic script, main thread only)
  - indexURL: `https://cdn.jsdelivr.net/pyodide/v314.0.8/full/`
- **Download sizes** (raw / brotli): `pyodide.asm.wasm` 9.6 MB / 3.4 MB; `pyodide.asm.mjs` 1.25 MB / 262 KB; `python_stdlib.zip` 2.5 MB; numpy wheel 2.96 MB. About 6.2 MB over the wire for the core, 9.2 MB with numpy.
- **numpy**: yes, `await pyodide.loadPackage("numpy")` loads numpy 2.4.6 from the same indexURL (`pyodide-lock.json` lists 357 packages, including pandas 3.0.2, scipy 1.18.0, scikit-learn 1.8.0, matplotlib 3.10.8, tiktoken 0.12.0, micropip 0.11.1).
- **Worker type**: the docs say Pyodide requires a module worker (`new Worker(url, { type: "module" })`); classic workers with `importScripts()` are not supported.

**Interrupting Python.** The docs say interrupts need Pyodide in a web worker plus a `SharedArrayBuffer`, "which means that your server must set appropriate security headers". You pass the buffer to `pyodide.setInterruptBuffer()` and write `2` into it to raise `KeyboardInterrupt`.

**Confirmed that this does not work on GitHub Pages:**

- On the live GitHub Pages site, `self.crossOriginIsolated` is `false` and `typeof SharedArrayBuffer` is `"undefined"` (measured in the browser on the viewinter page). Its response headers carry no COOP or COEP.
- The request to let GitHub Pages set these headers, https://github.com/orgs/community/discussions/13309 (opened 2022-03-23), is still marked Unanswered; latest comment 2026-10-25.
- A service-worker shim that injects the headers exists as a community workaround. I did not evaluate it.

**Practical stop button: terminate the worker and create a new one.** Browser-verified:

- Cold start to first result: 1.5 s (warm HTTP cache). `loadPackage("numpy")` and import: 0.6 s more.
- `while True: pass` kept running; `worker.terminate()` stopped it; a fresh worker answered again in 1.7 s.
- Cost: all Python state is lost, so re-run the lesson's setup code after a restart. Keep the worker script tiny so restart is quick, and disable Run until the new worker is ready.

```js
// py-worker.js — load with: new Worker('py-worker.js', { type: 'module' })
import { loadPyodide } from 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs';
const ready = loadPyodide({ indexURL: 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/' });
self.onmessage = async ({ data: { id, code, packages } }) => {
  try {
    const py = await ready;
    if (packages) await py.loadPackage(packages);            // e.g. ['numpy']
    py.setStdout({ batched: (s) => self.postMessage({ id, stdout: s }) });
    const result = await py.runPythonAsync(code);
    self.postMessage({ id, done: true, result: String(result) });
  } catch (err) {
    self.postMessage({ id, done: true, error: String(err) });
  }
};
// Main thread stop button: worker.terminate(); worker = new Worker('py-worker.js', { type: 'module' });
```

`pyodide.loadPackagesFromImports(code)` (shown in the worker docs) loads whatever the code imports, as an alternative to naming packages.

### 2. Transformers.js 4.3.2 (`@huggingface/transformers`)

- **Docs opened**: https://huggingface.co/docs/transformers.js/index, the README pinned to this version (https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/README.md), and the dtype guide via Context7 (`guides/dtypes.md` at tag 4.3.2). The docs site's version picker stops at v3.8.1; `main` is 4.x.
- **Release**: https://github.com/huggingface/transformers.js/releases/tag/4.3.2, published 2026-10-28 UTC (npm 2026-10-27). `4.4.0-next.2` (2026-12-23) is a pre-release.
- **CDN ES module** (the form the README gives):

```html
<script type="module">
  import { pipeline } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';
</script>
```

- That URL serves `dist/transformers.min.js`: 588 KB raw, 141 KB brotli, self-contained. Do **not** use `dist/transformers.web.js` or `transformers.web.min.js` from a CDN; they import the bare specifiers `onnxruntime-common` and `onnxruntime-web/webgpu` and are meant for bundlers.
- The library then fetches the ONNX runtime by itself from `https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.0-dev.20260914-8d85527a0/dist/ort-wasm-simd-threaded.asyncify.wasm` (26.9 MB raw, 5.5 MB brotli) plus a 53 KB `.mjs`. To self-host, set `env.backends.onnx.wasm.wasmPaths`.
- Models download from `https://huggingface.co/<model>/resolve/main/...`. Hugging Face echoes the page's `Origin` in `access-control-allow-origin`, so this works from GitHub Pages. Files are cached in the browser Cache API by default (`env.useBrowserCache`).
- Without cross-origin isolation the WASM backend runs single-threaded (`numThreads` was 1 in the test). WebGPU is not affected.

**dtype → file**: `fp32` → `onnx/model.onnx`, `fp16` → `model_fp16.onnx`, `q8` → `model_quantized.onnx`, `q4` → `model_q4.onnx`, `q4f16` → `model_q4f16.onnx`. Defaults per the README: `fp32` on WebGPU, `q8` on WASM. In 4.x a decoder-only model always loads `onnx/model*.onnx`, not the older `decoder_model_merged*` files.

**Small causal language models** (sizes from the Hugging Face API today; "modified" is the repo's last-modified date):

| Model id | Quantised download | Other sizes | Notes |
|---|---|---|---|
| `onnx-community/TinyStories-3M-ONNX` | **17.0 MB** (q8) | q4f16 22.9, fp16 25.2, fp32 41.7 MB | GPT-Neo, 8 layers, GPT-2 tokenizer (vocab 50,257), tokenizer.json 3.6 MB. Modified 2025-03-12. **Browser-verified** on WASM q8 and WebGPU fp32. Only writes children's-story English. |
| `onnx-community/TinyStories-1M-ONNX` | 12.4 MB (q8) | q4f16 15.5 MB | Same family, smaller. Not run. |
| `onnx-community/SmolLM2-135M-ONNX` | **117.5 MB** (q4f16), 136.7 MB (q8) | q4 181.8, fp16 270.1, fp32 540.2 MB | Base (non-chat) SmolLM2, 30 layers, vocab 49,152. Weights are in a separate `.onnx_data` file, handled automatically. Modified 2025-09-29. **Browser-verified** on WebGPU q4f16; the WASM q8 path was not run for this model. |
| `HuggingFaceTB/SmolLM2-135M-Instruct` | 117.7 MB (q4f16), 137.1 MB (q8) | q4 182.1, fp16 270.3 MB | Chat-tuned, Apache-2.0, official repo with an `onnx/` folder. Modified 2025-09-22. Not run. |
| `onnx-community/SmolLM2-135M-Instruct-ONNX` | 117.3 MB (q4f16), 135.7 MB (q8) | | Modified 2025-03-17. Not run. |
| `onnx-community/gemma-3-270m-it-ONNX` | 272.6 MB (q4f16) | q4 322.9, q8 545.0 MB | Not run. |
| `onnx-community/Qwen2.5-0.5B-Instruct` | 483.0 MB (q4f16), 512.1 MB (q8) | q4 786.2 MB | Modified 2026-10-07. Not run. |
| `onnx-community/Qwen3-0.6B-ONNX` | 569.8 MB (q4f16), 617.7 MB (q8) | q4 919.1 MB | Modified 2026-11-11. Not run. |
| `Xenova/distilgpt2` | 236.7 MB (q8), 164.0 MB (fp16) | fp32 327.8 MB | Poor choice now: the small 84.9 MB file is `decoder_model_merged_quantized.onnx`, which 4.x does not load. Not run. |

The ids `onnx-community/SmolLM2-135M-Instruct` and `onnx-community/SmolLM2-360M-Instruct` do not exist (API returns an error); the real ids end in `-ONNX`.

Recommendation: `onnx-community/TinyStories-3M-ONNX` (17 MB) as the default for a lesson, because it loads in seconds and its next-token distributions are easy to read. Offer `onnx-community/SmolLM2-135M-ONNX` (118 MB) as an opt-in "bigger model" button. The Qwen models are too large for a casual visitor.

**Next-token logits for the last position, WebGPU with WASM fallback.** Browser-verified:

```js
import { AutoTokenizer, AutoModelForCausalLM, softmax }
  from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';

const MODEL = 'onnx-community/TinyStories-3M-ONNX';
const tok = await AutoTokenizer.from_pretrained(MODEL);

async function loadModel(onProgress) {
  if ('gpu' in navigator) {
    try {
      if (await navigator.gpu.requestAdapter()) {
        return await AutoModelForCausalLM.from_pretrained(MODEL,
          { device: 'webgpu', dtype: 'fp32', progress_callback: onProgress });
      }
    } catch (e) { console.warn('WebGPU failed, falling back to WASM', e); }
  }
  return await AutoModelForCausalLM.from_pretrained(MODEL,
    { device: 'wasm', dtype: 'q8', progress_callback: onProgress });
}
const model = await loadModel();

const inputs = tok('Once upon a time, there was a little');
const { logits } = await model(inputs);              // dims: [1, sequence, vocab]
const [, seq, vocab] = logits.dims;
const last = logits.data.subarray((seq - 1) * vocab, seq * vocab);   // last position
const probs = softmax(Array.from(last, Number));     // for temperature T: divide each logit by T first
const top = probs.map((p, id) => ({ id, p, token: tok.decode([id]) }))
                 .sort((a, b) => b.p - a.p).slice(0, 10);
```

Measured results:

- TinyStories-3M, WASM q8: load 4.6 s, forward pass 47 ms, logits `[1, 9, 50257]`, top tokens " girl" 0.669, " boy" 0.217, " bird" 0.025.
- TinyStories-3M, WebGPU fp32: " girl" 0.678, " boy" 0.205. First forward pass 1.2 s (shader compile).
- SmolLM2-135M, WebGPU q4f16 (for SmolLM2 use `dtype: 'q4f16'` on WebGPU): download 117.5 MB, load 14.4 s, forward 110 ms, logits `[1, 5, 49152]`; "The capital of France is" → " the" 0.372, " a" 0.066.

Notes on the pattern:

- `logits.slice(null, -1, null)` also selects the last position (returns dims `[1, vocab]`), and `await topk(tensor, k)` returns values and indices. Both ran.
- `progress_callback` receives `{ status: 'progress', file, loaded, total }`, enough for a download bar.
- The source also maps `device: 'auto'` to "WebGPU if present, else WASM". I did not test it; the explicit try/catch above is what ran.
- `model.generate({ ...inputs, max_new_tokens: 8, do_sample: false })` ran on the same model object.

**Sentence embeddings**: `Xenova/all-MiniLM-L6-v2` (Apache-2.0, modified 2025-07-22). q8 `model_quantized.onnx` is **23.0 MB**; q4f16 30.0, fp16 45.3, fp32 90.4 MB; tokenizer 0.7 MB; 384 dimensions. Browser-verified:

```js
import { pipeline, cos_sim } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';
const embed = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', { dtype: 'q8', device: 'wasm' });
const out = await embed(['A cat sits on the mat', 'A kitten is on the rug'], { pooling: 'mean', normalize: true });
const [a, b] = out.tolist();        // out.dims = [2, 384]
cos_sim(a, b);                      // 0.593 in the test; an unrelated sentence scored 0.071
```

Larger alternatives, not run: `Xenova/bge-small-en-v1.5` (q8 34.0 MB), `Xenova/multilingual-e5-small` (q8 118.3 MB).

### 3. Markdown parser

**Pick: marked 18.4.4**

- Docs opened: https://marked.js.org/ (shows `import { marked } from "https://cdn.jsdelivr.net/npm/marked/lib/marked.esm.js"`).
- Release: https://github.com/markedjs/marked/releases/tag/v18.4.4, 2026-12-22.
- URL: `https://cdn.jsdelivr.net/npm/marked@18.4.4/lib/marked.esm.js`. One file, no imports, already minified: 66 KB raw, 19 KB brotli. Exports `marked`, `parse`, `Marked`, `use` and others.
- The docs warn that marked does not sanitise output and recommend DOMPurify: `https://cdn.jsdelivr.net/npm/dompurify@3.5.2/dist/purify.es.mjs` (default export; 95 KB raw, 22 KB brotli; released 2026-12-20). Only needed if you ever render markdown you did not write.
- Browser-verified: headings, emphasis and GFM tables rendered; DOMPurify stripped an `onerror` attribute.

**Alternative: markdown-it 15.2.1** (2026-12-23). `https://cdn.jsdelivr.net/npm/markdown-it@15.2.1/dist/browser/markdown-it.esm.min.mjs`, default export, one file, 130 KB raw, 40 KB brotli. Browser-verified. Twice the size; better plugin system if you need custom block syntax.

### 4. Syntax highlighting and code editor

**CodeMirror 6 findings**

- CodeMirror's own bundling page (https://codemirror.net/examples/bundle/) says its modules "aren't directly loadable by the browser" and recommends a bundler for deployment.
- **jsDelivr `+esm` does not work.** `https://cdn.jsdelivr.net/npm/codemirror@6.0.2/+esm` plus `@codemirror/lang-python@6.2.1/+esm` pulls 7 different versions of `@codemirror/view` and 2 of `@codemirror/state`, because each package's bundle froze its dependency versions when it was built. In the browser it throws: "Unrecognized extension value in extension set … multiple instances of @codemirror/state are loaded".
- **esm.sh works.** `https://esm.sh/codemirror@6.0.2` resolves every dependency range to a single current version, so there are no duplicates. But the ranges are resolved at request time (the range-resolving stubs are served with a 10-minute cache), so what you get changes when a new CodeMirror package is released. It is not a true pin.
- **esm.sh with an import map is a true pin, and is browser-verified.** The `*` prefix makes esm.sh leave dependencies as bare names, which the import map resolves to exact versions. The editor mounted with line numbers and Python highlighting, and accepted an edit. 38 modules, about 536 KB uncompressed. Versions below are the latest on npm today.

```html
<script type="importmap">
{ "imports": {
  "codemirror":                  "https://esm.sh/*codemirror@6.0.2",
  "@codemirror/state":           "https://esm.sh/*@codemirror/state@6.7.6",
  "@codemirror/view":            "https://esm.sh/*@codemirror/view@6.44.5",
  "@codemirror/language":        "https://esm.sh/*@codemirror/language@6.13.1",
  "@codemirror/commands":        "https://esm.sh/*@codemirror/commands@6.11.2",
  "@codemirror/search":          "https://esm.sh/*@codemirror/search@6.7.3",
  "@codemirror/autocomplete":    "https://esm.sh/*@codemirror/autocomplete@6.20.4",
  "@codemirror/lint":            "https://esm.sh/*@codemirror/lint@6.9.8",
  "@codemirror/lang-python":     "https://esm.sh/*@codemirror/lang-python@6.2.1",
  "@codemirror/streamparser":    "https://esm.sh/*@codemirror/streamparser@6.0.0",
  "@lezer/common":               "https://esm.sh/*@lezer/common@1.5.7",
  "@lezer/highlight":            "https://esm.sh/*@lezer/highlight@1.2.5",
  "@lezer/lr":                   "https://esm.sh/*@lezer/lr@1.4.14",
  "@lezer/python":               "https://esm.sh/*@lezer/python@1.1.22",
  "style-mod":                   "https://esm.sh/*style-mod@4.1.5",
  "w3c-keyname":                 "https://esm.sh/*w3c-keyname@2.2.8",
  "crelt":                       "https://esm.sh/*crelt@1.0.7",
  "@marijn/find-cluster-break":  "https://esm.sh/*@marijn/find-cluster-break@1.0.4"
} }
</script>
<script type="module">
  import { EditorView, basicSetup } from 'codemirror';
  import { python } from '@codemirror/lang-python';
  new EditorView({ doc: 'print("hi")', extensions: [basicSetup, python()], parent: document.querySelector('#editor') });
</script>
```

Costs of the CodeMirror route: 18 pinned entries to maintain, a second CDN (esm.sh), and the import map must appear in every page before any module script. `@lezer/lr` also drags in four small esm.sh Node shims (`process`, `events`, `tty`, `async_hooks`, about 24 KB).

**Recommendation: start with a plain textarea plus highlight.js, and keep the CodeMirror import map as the upgrade.** For short lesson snippets the simpler route is one CDN, two small files and nothing to keep in sync.

- highlight.js docs: the README pinned to 11.13.0 (https://cdn.jsdelivr.net/npm/highlight.js@11.13.0/README.md) says browser ES modules must come from `@highlightjs/cdn-assets`, not the `highlight.js` package.
- URLs (11.13.0, released 2026-12-15, BSD-3-Clause):
  - `https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.13.0/es/core.min.js` (20 KB raw, 7.4 KB brotli; default export)
  - `https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.13.0/es/languages/python.min.js` (4.5 KB)
  - `.../es/languages/javascript.min.js` (6.8 KB), `.../es/languages/json.min.js` (0.7 KB)
  - `https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.13.0/styles/github.min.css` and `.../styles/github-dark.min.css` (1.3 KB each)
- Browser-verified: `hljs.registerLanguage('python', python)` then `hljs.highlight(code, { language: 'python' }).value`.
- Editing: lay a transparent `<textarea>` over a `<pre><code>` with identical font and padding, and re-highlight on `input`. A ready-made tiny version of this idea is CodeJar 5.0.0 (2026-11-09, MIT): `https://cdn.jsdelivr.net/npm/codejar@5.0.0/dist/codejar.js`, 13 KB, one file, no imports. The URL returns 200 but I did not run CodeJar.

### 5. OpenAI tokenizer in the browser

**Pick: gpt-tokenizer 4.1.2**

- Docs opened: README pinned to the version, https://cdn.jsdelivr.net/npm/gpt-tokenizer@4.1.2/README.md. It says ESM files are loadable directly in the browser and that global UMD bundles are no longer published.
- Release: https://github.com/niieani/gpt-tokenizer/releases/tag/4.1.2, 2026-11-10. MIT, no dependencies.
- **Encodings**: `o200k_base` (the default), `o200k_harmony`, `cl100k_base`, `p50k_base`, `p50k_edit`, `r50k_base`, and a `gpt2` alias. The README maps GPT-5, GPT-4.1, GPT-4o and the o-series to `o200k_base`.
- URLs:
  - `https://cdn.jsdelivr.net/npm/gpt-tokenizer@4.1.2/esm/encoding/o200k_base.js` — 23 small native modules; the bulk is `esm/bpeRanks/o200k_base.js` at 2.43 MB raw, **780 KB brotli**.
  - `https://cdn.jsdelivr.net/npm/gpt-tokenizer@4.1.2/esm/encoding/cl100k_base.js` — ranks file 1.16 MB raw.
  - Single-file form: `https://cdn.jsdelivr.net/npm/gpt-tokenizer@4.1.2/+esm` (o200k_base, 2.82 MB raw, 824 KB brotli).
- Browser-verified:

```js
import { encode, decode } from 'https://cdn.jsdelivr.net/npm/gpt-tokenizer@4.1.2/esm/encoding/o200k_base.js';
const ids = encode('Hello, world! नमस्ते');   // [13225, 11, 2375, 0, 100793, 14681, 628]
ids.map((id) => decode([id]));                // ['Hello', ',', ' world', '!', ' नम', 'स्त', 'े']
```

It loaded and encoded in 167 ms from a warm cache. `cl100k_base` gave `[9906, 11, 1917, 0]` for "Hello, world!". Other exports include `countTokens`, `encodeChat`, `isWithinTokenLimit` and `decodeGenerator`.

**Alternative: js-tiktoken 1.0.21** (2025-08-09, MIT; no release in 16 months). Has `gpt2`, `r50k_base`, `p50k_base`, `p50k_edit`, `cl100k_base`, `o200k_base`. Its files are not directly browser-loadable (one dependency, `base64-js`), so use the jsDelivr bundles: `https://cdn.jsdelivr.net/npm/js-tiktoken@1.0.21/lite/+esm` (5.6 KB) plus `https://cdn.jsdelivr.net/npm/js-tiktoken@1.0.21/ranks/o200k_base/+esm` (2.33 MB raw, 887 KB brotli). Browser-verified: `new Tiktoken(ranks).encode('Hello, world!')` returned the same ids as gpt-tokenizer. Avoid its main entry, which bundles every encoding (5.6 MB).

Note for the tokenizer lesson: TinyStories and SmolLM2 use their own tokenizers (GPT-2 BPE and a 49,152-token vocabulary), which Transformers.js loads with the model. gpt-tokenizer shows what OpenAI models see; the two will not agree on ids.

### 6. Handwriting font

**Pick: Kalam.** It is the only one of the four you named that has Devanagari.

| Font | Scripts (Fontsource API, https://api.fontsource.org/v1/fonts/<id>) | Weights |
|---|---|---|
| **Kalam** | devanagari, latin, latin-ext | 300, 400, 700 |
| Caveat | latin, latin-ext, cyrillic, cyrillic-ext | 400–700 (variable) |
| Patrick Hand | latin, latin-ext, vietnamese | 400 only |
| Shantell Sans | latin, latin-ext, cyrillic, cyrillic-ext, vietnamese | 300–800 (variable) |
| Playpen Sans Deva (not on your list) | devanagari, latin, latin-ext, emoji | 100–800 (variable) |

- **Licence**: SIL Open Font License 1.1 (OFL-1.1). Copyright 2014 Indian Type Foundry. Licence text opened at https://cdn.jsdelivr.net/npm/@fontsource/kalam@5.3.1/LICENSE. OFL allows self-hosting and bundling; keep the licence file next to the fonts.
- **Package**: `@fontsource/kalam` 5.3.1, published 2026-12-06 (font version v18, last modified 2025-09-11).
- **Docs opened**: https://fontsource.org/docs/getting-started/cdn. It recommends self-hosting and documents the URL form `cdn.jsdelivr.net/fontsource/fonts/{id}@{version}/{subset}-{weight}-{style}.woff2`.
- **woff2 files to copy into the repo**:
  - `https://cdn.jsdelivr.net/npm/@fontsource/kalam@5.3.1/files/kalam-latin-400-normal.woff2` (22 KB)
  - `https://cdn.jsdelivr.net/npm/@fontsource/kalam@5.3.1/files/kalam-latin-700-normal.woff2` (22 KB)
  - `https://cdn.jsdelivr.net/npm/@fontsource/kalam@5.3.1/files/kalam-devanagari-400-normal.woff2` (109 KB)
  - `https://cdn.jsdelivr.net/npm/@fontsource/kalam@5.3.1/files/kalam-devanagari-700-normal.woff2` (109 KB)
  - Optional: `.../files/kalam-latin-ext-400-normal.woff2` (12 KB)
- **Self-hosting CSS** (unicode ranges copied from the package's `400.css`, so the 109 KB Devanagari file downloads only on pages that use Devanagari):

```css
@font-face {
  font-family: 'Kalam'; font-style: normal; font-weight: 400; font-display: swap;
  src: url('fonts/kalam-latin-400-normal.woff2') format('woff2');
  unicode-range: U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD;
}
@font-face {
  font-family: 'Kalam'; font-style: normal; font-weight: 400; font-display: swap;
  src: url('fonts/kalam-devanagari-400-normal.woff2') format('woff2');
  unicode-range: U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+20F0,U+25CC,U+A830-A839,U+A8E0-A8FF,U+11B00-11B09;
}
```

- Browser-verified: the Devanagari file loaded through `FontFace` and `document.fonts.check('16px Kalam', 'नमस्ते')` returned true.
- Latin-only fallback if you want a lighter, plainer hand: Patrick Hand, `https://cdn.jsdelivr.net/npm/@fontsource/patrick-hand@5.3.1/files/patrick-hand-latin-400-normal.woff2` (24 KB, OFL-1.1, one weight). URL returns 200; not rendered.

Kalam is a casual hand with a slight slant. It suits labels, captions and margin notes; I would not set long body text in it.

### 7. KaTeX 0.19.1

- **Docs opened**: https://katex.org/docs/browser (its snippets show 0.19.1).
- **Release**: https://github.com/KaTeX/KaTeX/releases/tag/v0.19.1, 2026-10-23. MIT.
- **URLs**, with the integrity hashes printed on the docs page. I recomputed the three hashes from the files and they match.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/katex.min.css"
      integrity="sha384-WwGtaC6ywCHxA5cstpj/3+xIZvTez8dq2IcBQaXRkenHZ7FVVq1ZROtURwfbtTlG" crossorigin="anonymous">
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/katex.min.js"
        integrity="sha384-a1WQdjRj162i159OYq041X6I4K8NenkrI09LlPmiHg0YOb7CR+wJOraXwK9abpnE" crossorigin="anonymous"></script>
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/contrib/auto-render.min.js"
        integrity="sha384-bjyGPfbij8/NDKJhSGZNP/khQVgtHUE5exjm4Ydllo42FwIgYsdLO2lXGmRBf5Mz" crossorigin="anonymous"></script>
```

- **ES module form** (also on the docs page):
  - `https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/katex.mjs` (603 KB raw, 119 KB brotli; default export)
  - `https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/contrib/auto-render.mjs` (imports `../katex.mjs` relatively, so it works from the CDN)
- **Sizes**: `katex.min.css` 24.8 KB (2.9 KB brotli); `katex.min.js` 273 KB (63 KB brotli); 20 woff2 fonts totalling 260 KB, fetched on demand from `dist/fonts/` relative to the CSS. If you self-host, copy `dist/fonts/` alongside the CSS.
- Browser-verified: `katex.renderToString('\\mathrm{softmax}(z)_i = \\frac{e^{z_i}}{\\sum_j e^{z_j}}', { displayMode: true })` returned HTML with MathML; `katex.version` was `0.19.1`.

---

## Not checked

- No library was tested in Safari or Firefox; all browser runs were Chrome 152 on macOS.
- The viewinter MCP, RAG, LangGraph and vector-database lessons were read as markdown source, not rendered.
- CodeJar, Patrick Hand, TinyStories-1M, SmolLM2-135M-Instruct, Qwen, Gemma and the two larger embedding models: URLs and sizes only, not run.
- The service-worker workaround for cross-origin isolation on GitHub Pages was not evaluated.
- Whether the model ids hard-coded in viewinter's labs are still current.
