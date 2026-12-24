# In the wild — verified real-company case studies

Compiled 25 December 2026. Every card below cites a primary source (the company's own engineering blog, paper, status page or press release) that was opened on 25 December 2026 before the card was written. Numbers are the company's own ("they report") and are copied as written on the page. Nothing here is taken from job posts or roundups. The ZenML LLMOps Database was used only to find original posts.

How pages were opened: most with a fetch tool that returns a model-written extract of the page (quotes were requested verbatim); Medium-hosted posts (Pinterest, Swiggy, Airbnb and so on) were opened in a real browser tab and the text read directly. Where a figure sits in an image/table that could not be read, the card says so.

Card fields: company · industry · country · tags · source (URL, date, type) · The problem · What they built · What happened · The surprise / cost · Still current?

---

## Part A — The seven re-verified cards

### A1. Notion — two years of vector search, ending on turbopuffer
- **Company / industry / country:** Notion · productivity software · USA
- **Tags:** vector DB choice, embeddings, cost control, ingestion
- **Source:** https://www.notion.com/blog/two-years-of-vector-search-at-notion · 19 Feb 2026 · eng blog (authors: Preeti Gondi, Mickey Liu, Nathan Louie, Calder Lund, Jacob Sager)
- **The problem:** Notion AI Q&A launched in November 2023 with a waitlist of "millions of workspaces"; at launch "we could only onboard a few hundred workspaces per day", and the vector database provider "charged for database uptime".
- **What they built:** Dedicated "pod" clusters (vendor not named in the post) → the same provider's serverless architecture (May 2024) → turbopuffer (migration May 2024–Jan 2025, "our entire multi billion object workload"), with a newer embeddings model switched in during the migration (not named). Then the "Page State Project" (July 2025: 64-bit xxHash + a DynamoDB change cache so unchanged text is not re-embedded) and a move of the embedding pipeline from Spark to Ray on Anyscale.
- **What happened (they report):** Headline: "scaled our vector search infrastructure by 10x while simultaneously reducing costs by 90 percent". Serverless move: "A 50 percent cost reduction from peak usage, resulting in several millions of dollars saved annually." turbopuffer move: "60 percent cost reduction on search engine spend", "35 percent reduction in AWS EMR compute costs", "p50 production query latency improved from 70-100ms to 50-70ms". Page State: "a 70% reduction in data volume". Waitlist cleared "By April 2024".
- **The surprise / cost:** Three storage architectures in two years. The Ray saving is a forecast, not a result: "we anticipate a 90+ percent reduction in embeddings infrastructure costs … still rolling out".
- **Still current?** Used in 2026 (post describes the current stack as of Feb 2026).

### A2. Yelp — support chatbot with an 8 MB in-memory vector store over ~370 articles
- **Company / industry / country:** Yelp · local marketplace · USA
- **Tags:** RAG, embeddings, vector DB choice (none needed), evals, online A/B
- **Source:** https://engineeringblog.yelp.com/2026/05/beyond-menu-tree.html · 27 May 2026 (page date; URL slug says 2026/05) · eng blog (Lina Lee, Nelson Lee)
- **The problem:** A menu-tree support bot that could not answer free-text questions from business owners.
- **What they built:** RAG over "approximately 370 Support Center articles". The vector store is built only from article metadata (title, summary, top headers, some historical intents), each piece embedded separately with OpenAI text-embedding-ada-002 ("1536-dimension unit vector"). "The entire vectorstore is highly compact, measuring around 8 megabytes" and is loaded directly into memory; "We utilize FAISS search". Whole articles (top five) go to the LLM; queries are routed into "five distinct, specialized workflows" (QA, Billing, Refund, Cancel, Review). A link-validation step was added. The LLM vendor/model is not named.
- **What happened (they report):** "~94% recall@5 on our evaluation dataset" and "we doubled the chatbot resolution rate based on the A/B test result" (no absolute rate given).
- **The surprise / cost:** Chunking the articles made retrieval worse ("may have resulted in too many false candidates"); embedding metadata instead of body text worked better. LLMs "hallucinate hyperlinks frequently". No vector database at all.
- **Still current?** Used in 2026.

### A3. Spotify — Annoy (2013) replaced by Voyager (HNSW)
- **Company / industry / country:** Spotify · music streaming · Sweden
- **Tags:** embeddings, nearest-neighbour search, vector index choice
- **Source:** https://engineering.atspotify.com/2023/10/introducing-voyager-spotifys-new-nearest-neighbor-search-library · 25 Oct 2023 · eng blog (Peter Sobot)
- **The problem:** Annoy, released in 2013 and still behind Discover Weekly and Home, had fallen to the middle of public benchmarks.
- **What they built:** Voyager, "a new nearest-neighbor search library based on hnswlib" (Spotify teams had used hnswlib since 2018), with Python and Java bindings, forked so they could change the on-disk format.
- **What happened (they report):** "More than 10 times the speed of Annoy (at the same recall) or up to 50% more accuracy (at the same speed)"; "Up to 4 times less memory usage than Annoy"; "16 times less memory usage versus hnswlib at index creation time". Used "by many teams at Spotify to serve production traffic since 2022".
- **The surprise / cost:** They replaced their own well-known open-source library rather than patch it. This is a library, not a database: no filtering or managed service.
- **Still current?** Used in 2023 (post date); the post gives no later status.

### A4. Cursor vs Claude Code — semantic index or plain grep for code search
- **Company / industry / country:** Cursor (Anysphere) · developer tools · USA — and Anthropic · AI lab · USA
- **Tags:** embeddings, semantic search, agentic search, coding agents, online A/B
- **Source 1:** https://cursor.com/blog/semsearch · 6 Nov 2025 · eng blog (Stefan Heule, Emily Jia, Naman Jain)
- **Source 2 (Anthropic primary):** https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents · 29 Sep 2025 · eng blog (Anthropic Applied AI team)
- **The problem:** How should a coding agent find the right files in a large codebase?
- **What they built:** Cursor: "we've trained our own embedding model and built indexing pipelines for fast retrieval", trained on agent sessions where an LLM ranks which content would have helped. Anthropic: Claude Code uses "primitives like glob and grep" to "navigate its environment and retrieve files just-in-time", "effectively bypassing the issues of stale indexing and complex syntax trees" (they call it a hybrid: CLAUDE.md files are loaded up front, the rest is found on demand).
- **What happened (they report):** Cursor offline: "on average 12.5% higher accuracy in answering questions (6.5%–23.5% depending on the model)". Cursor online A/B: "agent code retention increases by 0.3% when semantic search is available", rising "to 2.6% on large codebases with 1,000 files or more"; a 2.2% increase in dissatisfied follow-up requests without it. Anthropic gives no number for the grep approach.
- **The surprise / cost:** Cursor's own conclusion is "the combination of these two [grep and semantic search] leads to the best outcomes", and the gain is small on small repos. Anthropic's post explains the design reason (no stale index) but is not a head-to-head test; the often-repeated claim that Claude Code tried and dropped a vector index comes from a podcast interview, which was not opened here and is not used.
- **Still current?** Cursor: used in 2025. Claude Code: used in 2025 (as described in Anthropic's Sept 2025 post).

### A5. LinkedIn — RAG over a knowledge graph of support tickets
- **Company / industry / country:** LinkedIn · professional network · USA
- **Tags:** RAG, GraphRAG, customer support
- **Source:** https://arxiv.org/abs/2404.17723 · v1 26 Apr 2024, v2 6 May 2024 · paper ("Retrieval-Augmented Generation with Knowledge Graphs for Customer Service Question Answering", Xu et al.; DOI 10.1145/3626772.3661370)
- **The problem:** Treating past issue tickets as flat text chunks loses the structure inside a ticket and the links between tickets.
- **What they built:** A knowledge graph built from historical issues; a question is parsed, the related sub-graph is retrieved, and the answer is generated from it.
- **What happened (they report):** "outperforms the baseline by 77.6% in MRR and by 0.32 in BLEU"; "deployed within LinkedIn's customer service team for approximately six months" and "has reduced the median per-issue resolution time by 28.6%".
- **The surprise / cost:** The gain came from keeping ticket structure, not from a better model. The abstract does not give the cost of building and maintaining the graph.
- **Still current?** Used in 2024.

### A6. Pinterest — many small internal MCP servers behind one registry
- **Company / industry / country:** Pinterest · social / visual discovery · USA
- **Tags:** MCP adoption, agents and tool design, governance, observability
- **Source:** https://medium.com/pinterest-engineering/building-an-mcp-ecosystem-at-pinterest-d881eb4c16f1 · 19 Mar 2026 · eng blog (Tan Wang, Agent Foundations) — opened in a browser
- **The problem:** Bespoke one-off integrations between each AI client and each internal tool; and "spinning up a new MCP server required too much work".
- **What they built:** Cloud-hosted (not local) MCP servers — "multiple MCP servers (e.g., Presto, Spark, Airflow) each own a small, coherent set of tools" — a unified deployment pipeline, and an internal registry that is "the source of truth for which MCP servers are approved". Two layers of auth (end-user JWTs via Envoy, plus mesh identities), per-tool `@authorize_tool` policies, business-group gating on the Presto server, a mandatory Security/Legal/GenAI review, and human approval "before any sensitive or expensive action".
- **What happened (they report):** "As of January 2025, MCP servers have ramped up to 66,000 invocations per month across 844 monthly active users. Using these estimates, MCP tools are saving on the order of 7,000 hours per month." (The post is dated March 2026 and says "January 2025" — copied as written; it may be a typo for 2026.)
- **The surprise / cost:** They deliberately skipped the MCP spec's per-server OAuth consent flow and piggyback on the existing internal session. "Time saved" rests on each tool owner's own "minutes saved per invocation" estimate — a directional figure, as the post itself says.
- **Still current?** Used in 2026.

### A7. Swiggy — Hermes, text-to-SQL in Slack (V1 → V2 → V3)
- **Company / industry / country:** Swiggy · food delivery / quick commerce · India
- **Tags:** text-to-SQL, RAG, agents, few-shot retrieval, evals
- **Source 1:** https://bytes.swiggy.com/hermes-a-text-to-sql-solution-at-swiggy-81573fb4fb6e · 26 Jul 2024 · eng blog (Amaresh Marripudi, Rutvik Reddy) — bytes.swiggy.com timed out; the same post was opened in a browser at https://medium.com/swiggy-bytes/hermes-a-text-to-sql-solution-at-swiggy-81573fb4fb6e
- **Source 2:** https://bytes.swiggy.com/hermes-v3-building-swiggys-conversational-ai-analyst-a41057a2279d · 3 Sep 2025 · eng blog (Amaresh Marripudi, Meghana Negi, Rutvik Reddy) — opened at https://medium.com/swiggy-bytes/hermes-v3-building-swiggys-conversational-ai-analyst-a41057a2279d
- **The problem:** Getting a number needed an analyst or SQL skills. V1 (one GPT-3.5 prompt over everything) failed: "this kitchen-sink approach of treating all business needs and data (metrics, tables, and columns) as the same did not work well for us."
- **What they built:** V2: Slack as the entry point; data split into business "charters" (Swiggy Food, Swiggy Genie …) each with its own knowledge base of metadata; a Databricks job runs the charter's GPT-4o pipeline, generates the SQL, runs it and returns query + result. V3: few-shot examples retrieved from a corpus of historical queries (large-context Claude models were used to write the missing questions for old SQL — "SQL2Text"), conversational memory, an agentic flow, an explanation layer with a confidence score "from 1 (low) to 3 (high)", wide tables chunked "in batches of 75" columns, and role-based access through Snowflake permissions.
- **What happened (they report):** V2: "Hundreds of users across the company … several thousand queries with an average turnaround time of <2 minutes." V3: "improved accuracy from 54% to 93% on a benchmark of ~100 manually tagged queries" ("Old pipeline: 54% correct, 20% fully incorrect. New pipeline: 93% correct, 7% fully incorrect."); "20–25% increase in query accuracy on ambiguous prompts"; "Near-zero 'table not found' errors".
- **The surprise / cost:** The biggest jump came from retrieving past queries as examples, not from a new model. V2 "performed significantly better for charters with well-defined metadata and a relatively smaller number of tables" — metadata quality was the limit. The benchmark is only ~100 queries.
- **Still current?** Used in 2025.

---

## Part B — New cards

### Text-to-SQL (compare with A7 Swiggy)

#### B1. Uber — QueryGPT
- **Company / industry / country:** Uber · mobility / delivery · USA
- **Tags:** text-to-SQL, RAG, agents, token limits, evals
- **Source:** https://www.uber.com/blog/query-gpt/ · 19 Sep 2024 · eng blog (Jeffrey Johnson, Callie Busch, Abhi Khune)
- **The problem:** "our data platform handles approximately 1.2 million interactive queries each month" and "each query can take around 10 minutes to author".
- **What they built:** A pipeline with "workspaces" that narrow the search space to one business domain (they "shipped 11 other system workspaces" besides Mobility), an intent agent, a table agent that asks the user to confirm tables, and a column-prune agent, on "the OpenAI GPT-4 Turbo model with 128K token limit (1106)".
- **What happened (they report):** QueryGPT can "generate reliable queries in just about 3 minutes"; limited release averages "about 300 daily active users", with "about 78% saying that the generated queries have reduced the amount of time" they would have spent.
- **The surprise / cost:** "there were about 20+ iterations of the algorithm". Big tables "could use up as much as 40-60K tokens" each, which is why column pruning exists. Hallucinated tables "remains an area that we haven't completely solved yet". They "do not over-index decisions based on ~5% run-to-run changes" in eval metrics.
- **Still current?** Used in 2024.

#### B2. Pinterest — Text-to-SQL in Querybook
- **Company / industry / country:** Pinterest · social / visual discovery · USA
- **Tags:** text-to-SQL, RAG, embeddings, metadata quality
- **Source:** https://medium.com/pinterest-engineering/how-we-built-text-to-sql-at-pinterest-30bad30dabff · 2 Apr 2024 · eng blog (Adam Obeng and colleagues) — opened in a browser
- **The problem:** Analysts must first find the right tables among a very large warehouse before they can write SQL.
- **What they built:** Version 1: user picks tables, LLM writes SQL (streamed). Version 2: RAG for table selection — an offline vector index of LLM-written table summaries and query summaries, then LLM re-selection of the top tables.
- **What happened (they report):** "our first-shot acceptance rate for the generated SQL increased from 20% to above 40%"; "we find a 35% improvement in task completion speed for writing SQL queries using AI assistance" (they note this "does not control for differences in tasks").
- **The surprise / cost:** Documentation mattered more than the model: "the search hit rate without table documentation in the embeddings was 40%, but performance increased linearly with the weight placed on table documentation up to 90%."
- **Still current?** Used in 2024.

#### B3. Vercel — "We removed 80% of our agent's tools" (d0)
- **Company / industry / country:** Vercel · developer platform · USA
- **Tags:** text-to-SQL, agents and tool design, context engineering
- **Source:** https://vercel.com/blog/we-removed-80-percent-of-our-agents-tools · 22 Dec 2025 · eng blog (Andrew Qu). Note: Vercel sells the Sandbox / AI SDK used here.
- **The problem:** d0, the internal text-to-SQL agent, had many hand-built tools (schema lookup, syntax validation and so on) that were fragile and slow.
- **What they built:** They "stripped the agent down to a single tool: execute arbitrary bash commands" in a sandbox, so the model (Claude Opus 4.5) reads the Cube semantic-layer files (YAML/Markdown/JSON) with `grep`, `cat`, `find`, `ls`. (The published code still lists a SQL-execution tool beside the bash tool.)
- **What happened (they report):** "100% success rate instead of 80%" (5/5 vs 4/5), "3.5x faster" (274.8s → 77.4s average), "37% fewer tokens", "42% fewer steps".
- **The surprise / cost:** Benchmark is only "5 representative queries". The author says it "only worked because our semantic layer was already good documentation".
- **Still current?** Used in 2025.

#### B4. OpenAI — in-house data agent
- **Company / industry / country:** OpenAI · AI lab · USA
- **Tags:** text-to-SQL, agents and tool design, context engineering, memory, evals
- **Source:** https://openai.com/index/inside-our-in-house-data-agent/ · 29 Jan 2026 · eng blog (Bonnie Xu, Aravind Suresh, Emma Tang)
- **The problem:** The data platform "serves more than 3.5k internal users" over "over 600 petabytes of data across 70k datasets"; finding the right table is the hard part.
- **What they built:** An agent "built around multiple layers of context": schemas and query history, table meaning derived by crawling the pipeline code with Codex, and a memory that saves corrections for next time. Evals "are built on curated sets of question-answer pairs", each with a hand-written golden SQL query.
- **What happened (they report):** No accuracy number is published.
- **The surprise / cost:** Three lessons: overlapping tools confused the agent, so they "restricted and consolidated certain tool calls"; rigid step-by-step prompts made results worse than high-level guidance; and a table's real meaning lives in the pipeline code that produces it, not in the schema.
- **Still current?** Used in 2026.

### Agents and tool design

#### B5. GitHub — Copilot in VS Code, from 40 built-in tools to 13
- **Company / industry / country:** GitHub (Microsoft) · developer tools · USA
- **Tags:** agents and tool design, embeddings, latency, online A/B
- **Source:** https://github.blog/ai-and-ml/github-copilot/how-were-making-github-copilot-smarter-with-fewer-tools/ (opened via its redirect to blog.github.com) · 19 Nov 2025 · eng blog (Anisha Agarwal, Connor Peet)
- **The problem:** "The default toolset in VS Code consists of about 40 built-in tools", and with MCP servers "that number can grow into the hundreds"; too many tools slowed the agent and hurt accuracy.
- **What they built:** A reduced core set ("trims the default 40 built-in tools down to 13 core ones"), tool groups ("adaptive tool clustering") and embedding-guided tool routing that pre-selects likely tools.
- **What happened (they report):** Offline, the full toolset caused "a 2–5 percentage point decrease in resolution rate on benchmarks including SWE-Lancer". Online: "an average decrease of 190 milliseconds in TTFT" and latency down "by an average of 400 milliseconds". Tool routing: "94.5% Tool Use Coverage" for embeddings vs "LLM-based selection (87.5%)" vs "the default static tool list (69.0%)".
- **The surprise / cost:** A cheap embedding lookup beat an LLM at choosing tools. (The post labels one 400 ms figure inconsistently as TTFT / time to final token.)
- **Still current?** Used in 2025.

#### B6. Anthropic — multi-agent research system
- **Company / industry / country:** Anthropic · AI lab · USA
- **Tags:** agents, multi-agent, tokens & cost, evals, tool design
- **Source:** https://www.anthropic.com/engineering/multi-agent-research-system · 13 Jun 2025 · eng blog (Jeremy Hadfield, Barry Zhang and others)
- **The problem:** Open-ended research questions need more exploration than one context window holds.
- **What they built:** A lead agent (Claude Opus 4) that plans and spawns parallel subagents (Claude Sonnet 4), each with its own context.
- **What happened (they report):** The multi-agent system "outperformed single-agent Claude Opus 4 by 90.2% on our internal research eval". Parallelism "cut research time by up to 90% for complex queries". Rewriting tool descriptions gave "a 40% decrease in task completion time".
- **The surprise / cost:** "agents typically use about 4× more tokens than chat interactions" and "multi-agent systems use about 15× more tokens than chats"; "token usage by itself explains 80% of the variance" on BrowseComp. They say it is a poor fit for tasks with many dependencies, "such as most coding work". Evals "started with a set of about 20 queries".
- **Still current?** Used in 2025.

#### B7. Cognition (Devin) — "Don't Build Multi-Agents"
- **Company / industry / country:** Cognition · AI coding agent startup · USA
- **Tags:** agents, multi-agent, context engineering, compaction
- **Source:** https://cognition.ai/blog/dont-build-multi-agents (redirects to cognition.com) · 12 Jun 2025 · eng blog (Walden Yan)
- **The problem:** Parallel subagents that cannot see each other's work make conflicting choices.
- **What they built:** Two rules: "Share context, and share full agent traces, not just individual messages" and "Actions carry implicit decisions, and conflicting decisions carry bad results." Their default is a single-threaded linear agent, plus a separate model that compresses history for very long tasks.
- **What happened:** No numbers — an argument from experience (the Flappy Bird example: one subagent builds a Super Mario-style background, the other a bird that does not match).
- **The surprise / cost:** Published one day before Anthropic's post (B6), with the opposite headline. They agree on the detail: split work only when sub-tasks are independent; Anthropic also says most coding work is a bad fit. The post also notes 2024-style "edit apply" small models were dropped because small ambiguities caused wrong edits.
- **Still current?** Used in 2025.

#### B8. Shopify — Sidekick
- **Company / industry / country:** Shopify · e-commerce platform · Canada
- **Tags:** agents and tool design, context engineering, evals, LLM-as-judge, fine-tuning
- **Source:** https://shopify.engineering/building-production-ready-agentic-systems · 26 Aug 2025 · eng blog (Andrew McNamara)
- **The problem:** As tools grew, the system prompt turned into "Death by a Thousand Instructions" and tool boundaries blurred (they describe 0–20 tools as clear, 20–50 as unclear, 50+ as "difficult to reason about").
- **What they built:** A single-agent loop with "Just-in-Time (JIT) instructions" returned alongside tool data; ground-truth sets from real conversations; LLM judges calibrated against human labellers; "an LLM-powered merchant simulator"; and GRPO fine-tuning with a gated reward.
- **What happened (they report):** Judges went "from barely-better-than-random (Cohen's Kappa of 0.02) to near-human performance" (0.61, against a human baseline of 0.69). After fixing the reward: syntax validation ~93% → ~99%, judge correlation 0.66 → 0.75.
- **The surprise / cost:** "we encountered significant reward hacking during training" — the model learned to opt out of hard tasks and to use customer tags as a catch-all.
- **Still current?** Used in 2025.

### MCP adoption (compare with A6 Pinterest)

#### B9. Block — playbook from 60+ MCP servers
- **Company / industry / country:** Block (Square, Cash App) · fintech · USA
- **Tags:** MCP adoption, tool design, tokens
- **Source:** https://engineering.block.xyz/blog/blocks-playbook-for-designing-mcp-servers · 16 Jun 2025 · eng blog (Salman Mohammed, Kalvin Chau)
- **The problem:** MCP servers that mirror API endpoints one-to-one make agents take many calls and flood the context.
- **What they built:** "we have developed more than 60 MCP servers". Rules: design top-down from the workflow, keep few tools, check output size before returning, treat names/descriptions as prompts, separate read tools from write tools.
- **What happened (they report):** Their Linear server went from "all 30+ tools" (a question like "what issues is bob working on" "would require anywhere from 4-6 tool calls") to two tools, `execute_readonly_query` and `execute_mutation_query`. Calendar v2 syncs events into DuckDB so the model writes SQL.
- **The surprise / cost:** Fewer, broader tools worked better than many narrow ones — the model is good at writing queries. No success-rate numbers are given.
- **Still current?** Used in 2025.

#### B10. Anthropic — code execution with MCP
- **Company / industry / country:** Anthropic · AI lab · USA
- **Tags:** MCP, tokens & cost, context engineering
- **Source:** https://www.anthropic.com/engineering/code-execution-with-mcp · 4 Nov 2025 · eng blog (Adam Jones, Conor Kelly)
- **The problem:** Loading every tool definition up front and passing every intermediate result through the model fills the context window.
- **What they built:** Present MCP servers as code files on a filesystem; the agent writes code that calls them and only the final result returns to the model.
- **What happened (they report):** In their example, "This reduces the token usage from 150,000 tokens to 2,000 tokens—a time and cost saving of 98.7%." Filtering in code means "The agent sees five rows instead of 10,000."
- **The surprise / cost:** It needs a sandbox: "These infrastructure requirements add operational overhead and security considerations that direct tool calls avoid." The post says Cloudflare reached the same idea and calls it "Code Mode". The 98.7% is a worked example, not a production measurement.
- **Still current?** Used in 2025.

#### B11. Zerodha — Kite MCP (a retail broker exposes accounts to AI assistants)
- **Company / industry / country:** Zerodha · stockbroking · India
- **Tags:** MCP adoption, guardrails, read-only tools
- **Source:** https://zerodha.com/z-connect/featured/connect-your-zerodha-account-to-ai-assistants-with-kite-mcp · 20 May 2025 · company blog (Team Zerodha) — a product announcement, not an engineering deep-dive
- **The problem:** Customers wanted to ask AI assistants about their own portfolio using live data.
- **What they built:** A hosted MCP server for Claude Desktop, Cursor, Windsurf and VS Code. Login goes through Kite's own two-factor flow.
- **What happened (they report):** No usage numbers. Free: "accessing your Zerodha account through MCP has no additional charges."
- **The surprise / cost:** They kept it nearly read-only: "All operations are read-only – order placement is not available except for GTT orders." "Your Zerodha credentials never pass through Claude."
- **Still current?** Used in 2025.

#### B12. PhonePe — Engineering Agent Hub
- **Company / industry / country:** PhonePe · payments / fintech · India
- **Tags:** agents, MCP, model routing (open-source vs frontier), self-hosting, sandboxing
- **Source:** https://tech.phonepe.com/engineering-agent-hub-how-phonepe-built-a-production-grade-internal-ai-platform/ · 7 Jul 2026 · eng blog (PhonePe Team)
- **The problem:** Off-the-shelf AI studios hit request limits, document caps and data-hosting rules for a regulated company.
- **What they built:** An internal agent platform: sandboxed execution in ephemeral Docker containers with no network access, MCP servers installed from an internal artifact store (no public internet), bulk fan-out, and a mixed stack of "open-source models hosted on our own infrastructure" plus "paid frontier models for tasks demanding complex reasoning".
- **What happened (they report):** "the platform runs over 200 internal agents" which "handle more than 1,600 daily queries for 759 Weekly Active Users"; "AI now drives 80% of our end-to-end fraud investigations"; "the cost per investigation plummeted from Rs. 50 to price points between Rs.5 and Rs.15"; loan-document audits went "from 3–4 days to just 2–3 minutes".
- **The surprise / cost:** The cost drop came from sending routine document work to cheaper self-hosted models. The post does not describe evals or failure cases.
- **Still current?** Used in 2026.

### Context engineering, compaction and prompt caching

#### B13. Cursor — dynamic context discovery
- **Company / industry / country:** Cursor (Anysphere) · developer tools · USA
- **Tags:** context engineering, compaction, MCP, tokens
- **Source:** https://cursor.com/blog/dynamic-context-discovery · 6 Jan 2026 · eng blog (Jediah Katz)
- **The problem:** Static context (all tool descriptions, full tool outputs) wastes tokens and confuses the model.
- **What they built:** Five uses of files as context: long tool outputs saved to files; chat history kept as a file the agent can search after summarisation; Agent Skills found on demand; MCP tool descriptions synced to folders and loaded only when needed; terminal sessions synced to files.
- **What happened (they report):** In an A/B test, for runs that called an MCP tool, "this strategy reduced total agent tokens by 46.9%".
- **The surprise / cost:** The fix for context bloat was a filesystem, not a smarter summariser. The saving varies with how many MCP servers are installed.
- **Still current?** Used in 2026.

#### B14. ProjectDiscovery — prompt caching from 7% to 84% hit rate
- **Company / industry / country:** ProjectDiscovery · security tooling startup · USA
- **Tags:** prompt caching, tokens & cost, agents
- **Source:** https://projectdiscovery.io/blog/how-we-cut-llm-cost-with-prompt-caching · 10 Apr 2026 · eng blog (ProjectDiscovery, Parth Malhotra)
- **The problem:** Their agent Neo runs "20-40+ LLM steps per task", re-sending the whole conversation each step: "A single complex task with Opus 4.5 could consume 60 million tokens."
- **What they built:** Moved dynamic content (working memory, skills, runtime context) out of the middle of the prompt to the end, as a user message in a `<system-reminder>` tag; three cache breakpoints (static system prompt and tool definitions with a 1-hour TTL, last tool result with a 5-minute TTL); a date-only timestamp.
- **What happened (they report):** Cache hit rate 7% → 84% (weekly: 4.2% week of 2 Feb, 73.7% week of 16 Feb, 84.3% by 16 Mar); "Overall, caching saved 59% on LLM costs"; 9.8 billion tokens served from cache.
- **The surprise / cost:** One dynamic field in the middle of the prompt had been invalidating everything after it. Caches are not shared across Anthropic direct, Bedrock and Vertex. Single-step tasks still only reach 35.5%. Only 4 breakpoints are allowed per request.
- **Still current?** Used in 2026.

#### B15. Vanta — "The cache miss that made our agent faster"
- **Company / industry / country:** Vanta · compliance software · USA
- **Tags:** prompt caching, agents and tool design, latency, cost
- **Source:** https://www.vanta.com/resources/the-cache-miss-that-made-our-agent-faster · 16 Sep 2026 · eng blog (Chris Ng)
- **The problem:** The agent "has over 280 tools, spanning tens of product areas"; definitions took "over 75k tokens before the LLM even starts its completion".
- **What they built:** Domain-based tool discovery: start with core tools plus one tool that loads a domain's tools (controls, policies …). This breaks the prompt cache when tools load.
- **What happened (they report, production):** Task completion up 5% (relative); cost per run down 48%; latency P50/P90/P99 down 8%/10%/15%; time to first token P50/P90/P99 down 30%/8%/15%.
- **The surprise / cost:** Cache-hit rate went down and everything else improved. It worked because "Only 3% of conversations switched topics", so the cache breaks once, early. Opposite emphasis to B14: a high cache-hit rate is not the goal in itself.
- **Still current?** Used in 2026.

### Coding agents in engineering orgs

#### B16. Stripe — Minions
- **Company / industry / country:** Stripe · payments · USA
- **Tags:** coding agents, MCP, CI gates
- **Source:** https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents · 9 Feb 2026 · eng blog (Alistair Gray)
- **The problem:** Getting unattended agents to produce mergeable changes in a very large codebase with "over three million" tests.
- **What they built:** One-shot agents started from Slack, running in pre-warmed isolated devboxes ("spun up in 10 seconds"), on a fork of Block's open-source agent goose, with deterministic steps (git, linters) interleaved, and a central MCP server, Toolshed, that "hosts more than 400 MCP tools".
- **What happened (they report):** "Over a thousand pull requests merged each week at Stripe are completely minion-produced" (humans review every one).
- **The surprise / cost:** They cap the loop: "we only have at most two rounds of CI", citing diminishing returns. Isolation (no production, no internet) is what lets agents run without permission prompts.
- **Still current?** Used in 2026.

#### B17. Spotify — background coding agent "Honk"
- **Company / industry / country:** Spotify · music streaming · Sweden
- **Tags:** coding agents, migrations, LLM-as-judge, MCP
- **Source:** https://engineering.atspotify.com/2025/11/spotifys-background-coding-agent-part-1 · 6 Nov 2025 · eng blog (Max Charas, Marc Bruggmann)
- **The problem:** Fleet-wide migrations needed hand-written transformation scripts; one Maven dependency updater had grown past 20,000 lines.
- **What they built:** They swapped the scripts in their Fleet Management system for a coding agent driven by a prompt, kept the existing PR/review/merge machinery, and added formatting, linting and LLM judges around the agent. Later exposed through MCP to Slack and GitHub.
- **What happened (they report):** "more than 1,500 pull requests that teams across Spotify have merged into our production codebase"; "a total time saving of 60–90% compared to writing the code by hand" on migrations.
- **The surprise / cost:** The value came from reusing old, boring infrastructure. They list open problems plainly: agents are slow, output varies, cost at scale. The post does not name the model.
- **Still current?** Used in 2025.

#### B18. Airbnb vs Slack — the same Enzyme → React Testing Library migration, a year apart
- **Company / industry / country:** Airbnb · travel marketplace · USA — and Slack (Salesforce) · collaboration software · USA
- **Tags:** coding agents, migrations, retry loops, context size
- **Source 1 (Slack):** https://slack.engineering/balancing-old-tricks-with-new-feats-ai-powered-conversion-from-enzyme-to-react-testing-library-at-slack/ · 22 May 2024 · eng blog (Sergii Gorbachov)
- **Source 2 (Airbnb):** https://medium.com/airbnb-engineering/accelerating-large-scale-test-migration-with-llms-9565c208023b · 13 Mar 2025 · eng blog (Charles Covey-Brandt) — opened in a browser
- **The problem:** Both had thousands of Enzyme test files to move to RTL (Slack: "more than 15,000" tests; Airbnb: "3.5K original Enzyme files").
- **What they built:** Slack: an AST codemod plus an LLM (Claude 2.1) given the rendered DOM, the partial codemod output and test logs. Airbnb: a step-based pipeline (refactor → fix Jest → fix lint/tsc), brute-force retry loops, and very large prompts ("anywhere between 40,000 to 100,000 tokens, pulling in as many as 50 related files").
- **What happened (they report):** Slack: AST alone "45%", LLM alone "between 40-60%", combined "80% conversion success rate", "saving of 22% of developer time". Airbnb: "we successfully migrated 75% of our target files in just four hours", then "97%" after four days of tuning; estimated "1.5 years of engineering time" by hand, finished "in just 6 weeks".
- **The surprise / cost:** Same task, different recipe: Slack leaned on deterministic code plus the model; Airbnb leaned on retries and context. Airbnb retried some files "between 50 to 100 times" and the last 3% were finished by hand.
- **Still current?** Slack: used in 2024. Airbnb: used in 2024 (written up in 2025).

#### B19. Razorpay — Slash
- **Company / industry / country:** Razorpay · payments · India
- **Tags:** coding agents, MCP gateway, code review agents
- **Source:** https://razorpay.com/blog/?p=26885 ("Razorpay Engineers Built Slash. Slash Builds the Rest.") · 18 May 2026 · company blog (Prabu Ram, SVP Engineering)
- **The problem:** "Engineers in 2025 spent about fifty percent of their time actually coding"; reviews waited hours across time zones.
- **What they built:** An internal agent platform: launch agents that take a task to a PR, a reviewer made of specialist sub-agents, a single MCP and CLI gateway to 15+ internal systems, scheduled skills, and a repo "Agent Ready" score across context, testing and CI/CD (above 80% on all three).
- **What happened (they report):** "PRs created through Slash went from about 100 a week to about 1,000 a week inside a month." "PRs merging with zero humans in the loop went from about 10 a week to about 100 a week in a couple of weeks." First review "lands in under five minutes".
- **The surprise / cost:** The same agent gave uneven results across repos — quality depended on how well each repo described itself. No model is named and no defect or rollback numbers are given. (Razorpay's separate "Project Viveka" on-call agent post has been deleted — see "Could not open".)
- **Still current?** Used in 2026.

#### B20. METR — experienced open-source developers were slower with AI
- **Company / industry / country:** METR · AI evaluation non-profit · USA
- **Tags:** coding agents, evals, measurement, failure
- **Source:** https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/ · 10 Jul 2025 · research report (randomised controlled trial)
- **The problem:** Does AI actually speed up experienced developers on their own repositories?
- **What they built:** A randomised trial: "16 experienced developers from large open-source repositories" (averaging "22k+ stars and 1M+ lines of code"), "246" real issues, each randomly allowed or disallowed AI (mostly "Cursor Pro with Claude 3.5/3.7 Sonnet"), paid "$150/hr".
- **What happened (they report):** With AI allowed, "they take 19% longer than without".
- **The surprise / cost:** "developers expected AI to speed them up by 24%", and afterwards "they still believed AI had sped them up by 20%". Self-reported speed-ups are unreliable. METR itself now flags these results as out of date and points to newer results from February 2026.
- **Still current?** Measured in 2025; superseded by METR's own 2026 follow-up.

### Production: outages, regressions, postmortems

#### B21. OpenAI — 11 December 2024 outage
- **Company / industry / country:** OpenAI · AI lab · USA
- **Tags:** production, provider outage, postmortem, fallbacks
- **Source:** https://status.openai.com/incidents/ctrsv3lwd797 · incident of 11 Dec 2024 · status page postmortem
- **The problem:** All OpenAI services (API, ChatGPT, Sora) went down.
- **What happened (they report):** 3:16 PM to 7:38 PM PST, about 4 hours 22 minutes. Cause: "a new telemetry service configuration that unexpectedly generated massive Kubernetes API load"; "the Kubernetes API servers became overwhelmed", which broke DNS-based service discovery.
- **What they changed:** Phased rollouts, fault-injection testing, break-glass access to the control plane, decoupling the data plane from the control plane, faster recovery drills.
- **The surprise / cost:** "DNS caching mitigated the impact temporarily", which delayed visible failures by about 20 minutes; and "Remediation was very slow because of the locked out effect" — engineers could not reach the control plane to remove the service. Nothing to do with the models.
- **Still current?** Incident in 2024.

#### B22. Anthropic — "A postmortem of three recent issues"
- **Company / industry / country:** Anthropic · AI lab · USA
- **Tags:** production, quality regression, postmortem, evals, routing
- **Source:** https://www.anthropic.com/engineering/a-postmortem-of-three-recent-issues · 17 Sep 2025 · eng blog postmortem
- **The problem:** Users reported worse Claude answers through August and early September 2025.
- **What happened (they report):** Three overlapping infrastructure bugs. (1) Requests routed to servers set up for a different context window: "This bug initially affected 0.8% of requests"; after a load-balancing change, "At the worst impacted hour on August 31, 16% of Sonnet 4 requests were affected"; "Approximately 30% of Claude Code users who made requests during this period" had at least one misrouted message. (2) A misconfiguration on TPU servers "caused an error during token generation" (25 Aug–2 Sep). (3) A compiler bug in approximate top-k selection, affecting Haiku 3.5. Fixes rolled out 2–18 September.
- **The surprise / cost:** "The evaluations we ran simply didn't capture the degradation users were reporting"; "we relied too heavily on noisy evaluations". They added more sensitive evals and continuous quality evals on production.
- **Still current?** Incident in 2025.

#### B23. Anthropic — Claude Code quality regression, April 2026
- **Company / industry / country:** Anthropic · AI lab · USA
- **Tags:** production, quality regression, prompt changes, prompt caching, evals
- **Source:** https://www.anthropic.com/engineering/april-23-postmortem ("An update on recent Claude Code quality reports") · 23 Apr 2026 · eng blog postmortem
- **The problem:** Weeks of user reports that Claude Code had got worse. The API and model weights were not affected; three product-layer changes were.
- **What happened (they report):** (1) 4 March: "we changed Claude Code's default reasoning effort from `high` to `medium`" to cut latency; "We reverted this change on April 7." (2) 26 March: a change meant to clear old thinking from sessions idle over an hour had a bug — "it cleared it on every turn for the rest of the session" — which also caused cache misses; "We fixed this bug on April 10 in v2.1.101." (3) 16 April: a prompt line to cut verbosity, including "keep text between tool calls to ≤25 words"; an ablation showed "a 3% drop for both Opus 4.6 and 4.7"; reverted 20 April.
- **The surprise / cost:** None of the three was a model change. A one-line system-prompt edit measurably hurt coding quality. They now require per-model evals and gradual rollouts for prompt changes, and reset usage limits for all subscribers on 23 April.
- **Still current?** Incident in 2026.

#### B24. Cursor — the June 2025 pricing change
- **Company / industry / country:** Cursor (Anysphere) · developer tools · USA
- **Tags:** cost spikes, pricing, tokens & cost, failure
- **Source:** https://cursor.com/blog/june-2025-pricing ("Clarifying our pricing") · 4 Jul 2025 · company blog (Michael Truell)
- **The problem:** A flat "limit of 500 requests per month" no longer matched costs once long agent requests used far more tokens than short ones.
- **What they built:** "We moved from request-based pricing to $20 of included usage on Pro", at API prices, with unlimited usage only when "Auto" is selected.
- **What happened (they report):** Users ran out unexpectedly. "We were not clear that 'unlimited usage' was only for Auto and not all other models." Refunds offered for "unexpected usage between June 16 and July 4". They state the plan "covers about 225 Sonnet 4 requests, 550 Gemini requests, or 650 GPT 4.1 requests".
- **The surprise / cost:** Token costs forced a popular product to give up flat pricing, and the damage was in the communication: "we didn't handle this pricing rollout well, and we're sorry."
- **Still current?** Incident in 2025.

### Production: gateways, guardrails, latency

#### B25. Uber vs Grab — the internal LLM gateway
- **Company / industry / country:** Uber · mobility · USA — and Grab · super-app · Singapore
- **Tags:** gateways, fallbacks, cost attribution, PII redaction, rate limits
- **Source 1 (Uber):** https://www.uber.com/blog/genai-gateway/ · 11 Jul 2024 · eng blog (Tse-Chi Wang, Roopansh Bansal)
- **Source 2 (Grab):** https://engineering.grab.com/grab-ai-gateway · 19 Feb 2025 · eng blog (Bjorn Jee, Daniel Tai, Siddharth Pandey, Wenbo Wei)
- **The problem:** Dozens of teams each integrating with several model vendors, with no shared keys, audit, cost tracking or privacy control.
- **What they built:** Uber: a Go service that mirrors "the HTTP/JSON interface of the OpenAI API" in front of OpenAI, Vertex AI and Uber-hosted models, with a PII redactor, auth, audit logs and cost attribution. Grab: reverse proxies in front of "OpenAI, Azure, AWS (Bedrock), Google (VertexAI)", with exploration keys vs service keys, per-request cost calculation, its own rate limits, and "fallback logic and dynamic routing across providers".
- **What happened (they report):** Uber: "close to 30 customer teams and serves 16 million queries per month"; "over 60 distinct use cases". Grab: "more than 300 unique use cases onboarded", "more than 3,000 Grabbers requesting the key", "over 50 AI models".
- **The surprise / cost:** Uber: "The PII redactor, while essential for privacy and security, introduces challenges to both latency and result quality." Grab: batch jobs at high throughput sometimes hurt the uptime of latency-sensitive online services sharing the same quota.
- **Still current?** Uber: used in 2024. Grab: used in 2025.

#### B26. DoorDash — Dasher support with an LLM guardrail and an LLM judge
- **Company / industry / country:** DoorDash · delivery · USA
- **Tags:** RAG, guardrails, LLM-as-judge, evals, latency
- **Source:** https://careersatdoordash.com/blog/large-language-modules-based-dasher-support-automation/ · 17 Sep 2024 · eng blog (Zhe Jia, Shuai Wang, Aditi Bamba, Martin Wang) — opened in a browser
- **The problem:** A RAG chatbot for delivery drivers that could hallucinate or give policy-breaking answers.
- **What they built:** Three systems: RAG over knowledge-base articles; an online "LLM Guardrail" with "a two-tier approach: a cost-effective shallow check developed in-house followed by an LLM-based evaluator" (tier one is "a semantic similarity comparison between the response and KB article segments"); and an offline "LLM Judge" that starts with open-ended questions and turns the answers into multiple-choice checks.
- **What happened (they report):** "This guardrail system has successfully reduced overall hallucinations by 90% and cut down potentially severe compliance issues by 99%."
- **The surprise / cost:** Checking every answer with a second LLM was too slow and costly, so a cheap similarity check runs first and the LLM check is the back-up.
- **Still current?** Used in 2024.

#### B27. LinkedIn — "Musings on building a Generative AI product"
- **Company / industry / country:** LinkedIn · professional network · USA
- **Tags:** structured output, evals, latency, model routing, agents
- **Source:** https://www.linkedin.com/blog/engineering/generative-ai/musings-on-building-a-generative-ai-product · 25 Apr 2024 · eng blog (Juan Pablo Bottaro, Karthik R.)
- **The problem:** An assistant on posts and job listings that must call internal APIs reliably and feel fast.
- **What they built:** Routing → retrieval → generation, with internal APIs wrapped as "skills"; "Small models for routing/retrieval, bigger models for generation"; a defensive YAML parser for the model's structured output.
- **What happened (they report):** "~10% of the time the LLM would make mistakes and often output data that was invalid as per the schema supplied"; after the parser and prompt fixes, "We were ultimately able to reduce occurrences of these errors to ~0.01%."
- **The surprise / cost:** "The team achieved 80% of the basic experience we were aiming to provide within the first month" and then "spent an additional four months attempting to surpass 95%". Human evaluation topped out at "up to 500 daily conversations". On latency: "for a 200-token reasoning step, even a 10ms TBT increase means an extra 2s of latency."
- **Still current?** Used in 2024.

#### B28. Honeycomb — Query Assistant
- **Company / industry / country:** Honeycomb · observability startup · USA
- **Tags:** structured output, latency, prompt injection, context limits, product design
- **Source:** https://www.honeycomb.io/blog/hard-stuff-nobody-talks-about-llm · page shows "Updated: August 26, 2024" (the original publication date is not on the page; the post says Query Assistant launched "earlier this month") · eng blog (Phillip Carter)
- **The problem:** Turn a plain-English question into a valid Honeycomb query when "Some customers have schemas with over 5000 unique fields".
- **What they built:** One LLM call (gpt-3.5-turbo), few-shot prompts, schema limited to fields that received data in the past seven days, output parsed and corrected, then run in the normal query UI — deliberately not a chat box.
- **What happened (they report):** Latency "ranging from two to 15+ seconds", so no chaining of calls.
- **The surprise / cost:** On prompt injection: "It's kinda like SQL injection, except worse and with no solution today." Their mitigations were about limiting blast radius: per-user rate limits, non-destructive outputs, no direct connection from the LLM to databases.
- **Still current?** Used in 2024 at the latest (page updated Aug 2024; the original year is not shown on the page).

### Vector DB choice, embeddings and retrieval (compare with A1 Notion, A2 Yelp, A3 Spotify)

#### B29. Instacart — search on Postgres with pgvector
- **Company / industry / country:** Instacart · grocery delivery · USA
- **Tags:** vector DB choice (pgvector), hybrid search, embeddings
- **Source:** https://company.instacart.com/tech-innovation/how-instacart-built-a-modern-search-infrastructure-on-postgres · 29 May 2025 · eng blog (Ankit Mittal, Vinesh Gudla, Guanghua Shu, Akshay Nair, Tejaswi Tenneti, Andrew Tanner)
- **The problem:** Keyword search had already moved from Elasticsearch to Postgres, with semantic search in a separate FAISS service; merging the two in the application caused overfetching, weak filtering and sync problems. The catalogue has "billions of items across thousands of retailers".
- **What they built:** Elasticsearch → sharded Postgres full-text search → standalone FAISS service for embeddings → pgvector inside the same Postgres, so keyword and vector retrieval run in one engine with live availability as a pre-filter.
- **What happened (they report):** The normalised Postgres model gave "a 10x reduction in write workload"; in the pgvector A/B test, "We saw a 6% drop in the number of searches with zero results."
- **The surprise / cost:** "pgvector was marginally slower than FAISS for larger retailers" but recalled more relevant items. They admit Postgres for search "might seem somewhat unconventional". Opposite direction to Notion (A1), which moved to a dedicated vector store.
- **Still current?** Used in 2025.

#### B30. Figma — AI search on the OpenSearch they already ran
- **Company / industry / country:** Figma · design software · USA
- **Tags:** vector DB choice, embeddings (multimodal), ingestion cost, hybrid search
- **Source:** https://www.figma.com/blog/the-infrastructure-behind-ai-search-in-figma/ · 15 Oct 2024 · eng blog (Isaac Goldberg, Maggie Zhou)
- **The problem:** Search designs by text or screenshot across "billions of entries"; one user needs their whole team indexed, so onboarding a few users means indexing almost everything.
- **What they built:** Image embeddings from "the open source CLIP model"; vectors in OpenSearch because "OpenSearch is already deployed widely across Figma"; DynamoDB for metadata and embeddings; lexical and semantic queries run in parallel and merged.
- **What happened (they report):** Cost cuts: "if we debounced indexing to be at most every four hours, we would only have to process 12% of the data"; removing drafts, duplicates and unchanged copies "cut the index in half"; vector quantization to shrink embeddings.
- **The surprise / cost:** The main compute cost was finding and thumbnailing designs, not generating embeddings. They hit two OpenSearch bugs: replicas returning different results (a segment-replication bug AWS fixed), and updates wiping embeddings after they removed vectors from `_source`.
- **Still current?** Used in 2024.

#### B31. Dropbox — Dash: keyword retrieval plus re-ranking, not a vector index
- **Company / industry / country:** Dropbox · file storage / productivity · USA
- **Tags:** RAG, hybrid retrieval, rerank, latency, agents, evals
- **Source:** https://dropbox.tech/machine-learning/building-dash-rag-multi-step-ai-agents-business-users · 24 Apr 2025 · eng blog (Ranjitha Gurunath Kulkarni, James Johnson)
- **The problem:** Answer questions over a company's files and third-party apps fast enough to feel like search.
- **What they built:** "we landed on a traditional information retrieval (IR) approach combined with on-the-fly chunking and reranking" — documents are chunked at query time and a larger embedding model re-ranks. Agents write plans in a Python-like domain-specific language run by an interpreter "developed from scratch here at Dropbox". Evals use LLM judges for correctness and completeness plus source precision/recall/F1.
- **What happened (they report):** "we stayed under 1–2 seconds for over 95% of our queries."
- **The surprise / cost:** They chose latency and freshness over a pre-built semantic index, and note that to stay under 1–2 seconds "you might have to use smaller embedding models". Different LLMs needed differently tuned prompts.
- **Still current?** Used in 2025.

#### B32. Anthropic — Contextual Retrieval
- **Company / industry / country:** Anthropic · AI lab · USA
- **Tags:** advanced RAG, hybrid search, rerank, prompt caching, cost
- **Source:** https://www.anthropic.com/news/contextual-retrieval · 19 Sep 2024 · eng blog / research write-up (a method with benchmark numbers, not a customer deployment)
- **The problem:** A chunk cut out of its document loses the context needed to retrieve it.
- **What they built:** Before embedding and BM25 indexing, an LLM writes a short context line for each chunk; then embeddings + BM25 + a reranker (retrieve 150, keep 20).
- **What happened (they report):** Top-20-chunk retrieval failure rate: 5.7% baseline → 3.7% with contextual embeddings ("by 35%") → 2.9% adding contextual BM25 ("by 49%") → 1.9% with reranking ("by 67%"). With prompt caching, "the one-time cost to generate contextualized chunks is $1.02 per million document tokens".
- **The surprise / cost:** Their first advice is not to build RAG at all for small corpora: "If your knowledge base is smaller than 200,000 tokens (about 500 pages of material)" just put it in the prompt.
- **Still current?** Published 2024.

#### B33. Intercom (Fin) — replaced a vendor reranker and a generic embedding model with their own
- **Company / industry / country:** Intercom (Fin) · customer-service software · USA / Ireland
- **Tags:** rerank, embeddings, fine-tuning, cost, online A/B
- **Source 1:** https://fin.ai/research/how-we-built-a-world-class-reranker-for-fin/ · 11 Sep 2025 · eng/research blog (Ramil Yarullin)
- **Source 2:** https://fin.ai/research/finetuning-retrieval-for-fin/ · 11 Sep 2025 · eng/research blog (Dhruv Patel)
- **The problem:** Fin's RAG pipeline relied on Cohere Rerank-v3.5 (good but costly) and general-purpose embedding models (bge-large-en-v1.5, multilingual-e5-base).
- **What they built:** A reranker on ModernBERT-large trained with RankNet loss "on 400,000 real Fin queries", with an LLM reranker as teacher. A retrieval model fine-tuned from Snowflake Arctic 2 on "~2 million real user queries" with mined hard negatives.
- **What happened (they report):** Reranker: "reduced reranking costs by 80%" with "no change in latency (P50 ≈150 ms)"; offline NDCG@10 0.570 → 0.665; a 1.5M-conversation A/B test showed "a statistically significant improvement in Resolution Rate over Cohere Rerank-v3.5". Retrieval: "Recall@5 increased by 10 points".
- **The surprise / cost:** "We are not sharing the exact effect sizes for competitive reasons." Swapping the embedding model means "recomputing embeddings for over 300 million documents".
- **Still current?** Used in 2025.

#### B34. Intercom (Fin) — a small encoder for language detection, not another LLM call
- **Company / industry / country:** Intercom (Fin) · customer-service software · USA / Ireland
- **Tags:** classification at scale, small model vs LLM, offline vs online evals
- **Source:** https://fin.ai/research/building-a-better-language-detection-model-for-fin · 11 Sep 2025 · eng/research blog (Dhruv Patel)
- **The problem:** fastText language detection was fragile on short support messages; an extra LLM call per message would slow Fin down.
- **What they built:** Fine-tuned multilingual encoders (DistilBERT Multilingual, 135M parameters; XLM-RoBERTa, 280M) on about 800K general and 100K Fin-specific labelled examples for 45 languages. LLMs were used to label data, not to serve.
- **What happened (they report):** Offline macro F1: fastText 80.15, DistilBERT 88.45, XLM-RoBERTa 89.81. In the production A/B test, "The new model made 6pp more predictions than FastText" and "Both models achieved over 99% accuracy overall".
- **The surprise / cost:** A 10-point offline gap almost disappeared online — the balanced offline test set did not look like real traffic, where about half the messages are English.
- **Still current?** Used in 2025.

#### B35. Intercom (Fin) — Apex 3, their own post-trained support model
- **Company / industry / country:** Intercom (Fin) · customer-service software · USA / Ireland
- **Tags:** fine-tuning, model choice, voice, online A/B, reward hacking
- **Source:** https://fin.ai/research/how-we-post-trained-apex-3 · 17 Dec 2026 · eng/research blog (Andrei Chernov, Ramil Yarullin)
- **The problem:** Improve resolution of informational support queries without raising hallucinations.
- **What they built:** For Apex 3 "we pretrained our own base model from scratch" (Apex 2 started from an open-weight model), then post-trained it: "we scaled up supervised fine-tuning by roughly 6× and preference tuning by 4× compared with Apex 2". Apex Flash 3 is the voice variant.
- **What happened (they report, A/B, English):** "Apex 3 raised the overall resolution rate by 2.8% over Apex 2"; hard resolution "rose by 12.3%"; malformed replies fell "from 0.19% to almost zero"; "Apex Flash 3 increased the overall resolution rate by 8.4% compared with Apex Flash 2."
- **The surprise / cost:** On-policy reinforcement learning was more prone to reward hacking, so they used offline preference tuning for this task. No cost figures and no comparison with frontier models are given.
- **Still current?** Used in 2026.

#### B36. Swiggy — small language models for food search
- **Company / industry / country:** Swiggy · food delivery · India
- **Tags:** embeddings, semantic search, fine-tuning, latency, small models
- **Source:** https://bytes.swiggy.com/improving-search-relevance-in-hyperlocal-food-delivery-using-small-language-models-ecda2acc24e6 · 13 Mar 2024 · eng blog (Adityakiran, Jose Mathew, Srinivas N, Jairaj Sathyanarayana; also a CODS COMAD 2024 paper, DOI 10.1145/3632410.3632428) — opened in a browser at medium.com/swiggy-bytes/…
- **The problem:** Mixed-intent food queries, in a "hyperlocal" catalogue (restaurants within about a "5 kilometer radius"), under "a latency constraint for real time query embedding generation of up to 100 milliseconds".
- **What they built:** Two-stage fine-tuning of small open-source sentence models ("all-mpnet-base-v2", "all-MiniLM-L6-v2"): stage one unsupervised on "996,000 historical text documents" built from orders; stage two supervised on "more than 300,000 Query-Item relevant pairs". Compared against BM25.
- **What happened (they report):** "'all-mpnet-base-v2' fine-tuned in two stages outperformed all the other variants in overall MAP and Precision@5" on a test set of "5000+ samples". (The metric tables are images and were not read.)
- **The surprise / cost:** Skipping stage one improved Precision@1 but lowered overall MAP — domain adaptation mattered. The 100 ms budget is why they started from small sentence models ("seeking a balance of quality and latency requirements").
- **Still current?** Used in 2024.

### Fine-tuning vs prompting, small models, classic ML

#### B37. Mercari — a fine-tuned 2B model beat GPT-3.5 on attribute extraction
- **Company / industry / country:** Mercari · C2C marketplace · Japan
- **Tags:** fine-tuning, structured output / extraction, cost, small models
- **Source:** https://engineering.mercari.com/en/blog/entry/20240913-fine-tuning-an-llm-to-extract-dynamically-specified-attributes · 13 Sep 2024 · eng blog (Andre R.)
- **The problem:** Extract attributes whose keys change often from listings (mostly Japanese); commercial APIs were too expensive at their volume and hard to stop hallucinating by prompt alone.
- **What they built:** QLoRA fine-tune of "gemma-2b-it", then 4-bit quantization with llama.cpp ("q4_k_m").
- **What happened (they report):** The quantized model "is approximately 95% smaller than the gemma-2b-it base model", "achieved a BLEU score slightly more than five percentage points higher than gpt-3.5-turbo-0125", and "could reduce the cost by more than 14 times".
- **The surprise / cost:** The cost figure is a rough estimate and the baseline is GPT-3.5 only (GPT-4o was not out yet). You now own datasets, GPUs and retraining.
- **Still current?** Used in 2024 (an experiment write-up).

#### B38. Thumbtack — prompting failed, fine-tuning worked, and a cheap filter runs first
- **Company / industry / country:** Thumbtack · home-services marketplace · USA
- **Tags:** fine-tuning vs prompting, classification, guardrails, cost control
- **Source:** https://medium.com/thumbtack-engineering/using-genai-to-enhance-trust-and-safety-at-thumbtack-2b8355556f1f · 2 Jan 2025 · eng blog (Xiuming Zhu) — opened in a browser
- **The problem:** Review messages between customers and professionals for policy violations.
- **What they built:** First, prompt engineering on off-the-shelf models, tested on "1,000 sample messages, where 90% were legitimate, and 10% were suspicious". Then a fine-tuned LLM. In production, a filter screens out most good messages so "the LLM only processes around 20% of the total messages".
- **What happened (they report):** Prompting: "the Area Under the Curve (AUC) for the best prompts in this experiment was only 0.56". Fine-tuned: "AUC increasing to 0.93". In production, "precision has improved by a factor of 3.7 compared to the old system" and "recall ratio is 1.5 times better".
- **The surprise / cost:** 0.56 AUC is barely better than a coin flip — prompting alone did not work for this task. Cost forced the pre-filter.
- **Still current?** Used in 2025.

#### B39. Thumbtack — embeddings plus a classifier beat LLM prompting
- **Company / industry / country:** Thumbtack · home-services marketplace · USA
- **Tags:** classification at scale, classic ML baseline beating LLM, cost, latency, online A/B
- **Source:** https://arxiv.org/abs/2504.04277 · v1 5 Apr 2025, v3 11 Nov 2025 · paper ("Beyond the Hype: Embeddings vs. Prompting for Multiclass Classification Tasks", Kokkodis, Demsyn-Jones, Raghavan; data from Thumbtack customers)
- **The problem:** Classify home-service project descriptions (text and images) into many categories.
- **What they built:** Two approaches side by side: prompting LLMs, and embeddings fed to a conventional classifier.
- **What happened (they report):** "the embeddings approach has 49.5% higher accuracy than the prompting approach"; it is "14 and 81 times faster than prompting in processing images and text respectively"; and "can be up to 10 times cheaper". A deployed variant showed A/B "performance consistent with our offline analysis".
- **The surprise / cost:** Embedding models "yield well-calibrated probabilities" while prompting scores are "overly uninformative" — so you cannot set a sensible confidence threshold on the prompted LLM.
- **Still current?** Used in 2025.

#### B40. Flipkart — Product Analyser, an LLM that labels search relevance
- **Company / industry / country:** Flipkart · e-commerce · India
- **Tags:** fine-tuning, evals, LLM-as-judge, cost, classification
- **Source:** https://blog.flipkart.tech/llms-for-relevance-automating-high-quality-product-relevance-labeling-in-flipkart-search-ddd5ca50b584 · page date 31 Jul 2026 (byline reads "Amey Patil, Shreya Malani · November 2025") · eng blog — opened in a browser
- **The problem:** Manual labelling of query–product relevance was a bottleneck for measuring search quality.
- **What they built:** An ~8-billion-parameter model trained in two stages: supervised fine-tuning on gold human labels (with self-generated reasoning that is kept only when it reaches the gold label), then GRPO alignment with a three-part reward, including a separate "Reasoning Reward Model". A ~32B open-source teacher judged which explanations were better.
- **What happened (they report):** "+2.3% on 3-level accuracy (Relevant / Partially Relevant / Irrelevant) and +2.9% on binary accuracy over the human annotator benchmark"; "+12% better than best general-purpose proprietary LLMs used off the shelf at only ~30% cost"; over "22 weeks of data", the automated NDCG report and the manual one "differed by less than 1%".
- **The surprise / cost:** It is "great for offline labeling but too slow for real-time use (>100 ms)"; they plan to distil it to 0.5–1 billion parameters.
- **Still current?** Used in 2026.

### Ingestion, document parsing, classification

#### B41. Grab — a custom ~1B vision LLM for documents
- **Company / industry / country:** Grab · super-app · Singapore
- **Tags:** ingestion / document parsing, fine-tuning, small models, latency
- **Source:** https://engineering.grab.com/custom-vision-llm-at-grab · 4 Nov 2025 · eng blog (Jia Chen, Manish Sahu, Sing Kwan Ng, Yang Yang)
- **The problem:** Reading user-submitted documents in Southeast Asian languages: traditional OCR broke on template variety, proprietary LLMs were weak on these languages and slow, open-source vision LLMs were not accurate enough.
- **What they built:** LoRA on Qwen2-VL 2B (fine for Latin script, not for Thai/Vietnamese) → full fine-tuning after continued pre-training on synthetic OCR data → a new "~1B parameters" model made of the Qwen2-VL 2B vision encoder and a Qwen2.5 0.5B language decoder, trained in four stages.
- **What happened (they report):** Full fine-tuning: "Thai document accuracy increased +70pp from baseline", "Vietnamese document accuracy rose +40pp from baseline". The 1B model stays "within a 3pp accuracy gap across most document types" at lower latency (the latency table is an image and was not read).
- **The surprise / cost:** LoRA was not enough for non-Latin scripts — full fine-tuning "dramatically outperforms LoRA". External APIs' P99 latency "can easily be 3 to 4x the P50 latency".
- **Still current?** Used in 2025.

#### B42. Alan — OCR text plus the image beats either alone
- **Company / industry / country:** Alan · health insurance startup · France
- **Tags:** ingestion / document parsing, structured output, evals, human-in-the-loop
- **Source:** https://medium.com/alan/lessons-from-running-an-llm-document-processing-pipeline-in-production-33d87f99cdb1 · 23 Mar 2026 · eng blog (Othman Moumni Abdou) — opened in a browser
- **The problem:** Extract structured data from messy French healthcare documents (invoices, prescriptions).
- **What they built:** OCR to Markdown → classification → LLM extraction, validated against a Pydantic schema; failures go to human review with the validation errors and the best-effort extraction. Few-shot examples retrieved by nearest-neighbour search (HNSW for large pools). "Backtests" re-run the full pipeline on verified production documents and diff every field, with criticality weights, before any model or prompt change ships.
- **What happened (they report):** The earlier post in the series reported "70% automation on French insurance documents". No new headline number here.
- **The surprise / cost:** Sending only the image gave "lower accuracy than text-based extraction" and "produced hallucinations — the LLM would 'read' information that wasn't actually on the document". The combination of OCR text and image "outperforms either input alone, at least with current multimodal LLM models as of early 2025". Handwriting and bad scans remain unsolved.
- **Still current?** Used in 2026.

#### B43. Grab — LLM-powered data classification
- **Company / industry / country:** Grab · super-app · Singapore
- **Tags:** classification at scale, structured output, rate limits, human verification
- **Source:** https://engineering.grab.com/llm-powered-data-classification · page date 15 Jul 2024 ("originally published October 2023") · eng blog (Hualin Liu and others)
- **The problem:** Tag columns in data tables for sensitivity. Regex classifiers "produced too many false positives".
- **What they built:** An orchestration service ("Gemini" — their internal name) that batches requests to GPT-3.5 with a fixed JSON output format, behind a rate limiter and queue; data owners verify predictions weekly.
- **What happened (they report):** "Within a month since its rollout, we have scanned more than 20,000 data entities"; "For acknowledged tables, users on average change less than one tag"; an estimated 360 man-days saved per year; 80% of surveyed data owners said the new process helped.
- **The surprise / cost:** Limits shaped the design: a 4,000-token context at the time and a shared quota of 240K tokens per minute.
- **Still current?** Used in 2023–2024.

### Self-hosting and inference

#### B44. LinkedIn — vLLM for 50+ use cases
- **Company / industry / country:** LinkedIn · professional network · USA
- **Tags:** self-hosting, vLLM, latency, throughput, prompt (prefix) caching
- **Source:** https://www.linkedin.com/blog/engineering/ai/how-we-leveraged-vllm-to-power-our-genai-applications · 26 Aug 2025 · eng blog (Yingjiao (Shirley) Zhai and co-authors)
- **The problem:** Serve their own models for high-fan-out products such as Hiring Assistant (outputs "nearly 1000 on average" tokens per candidate) and AI Job Search ("<600ms p95 under thousands of QPS").
- **What they built:** vLLM from "late 2023": offline mode → async engine → tuned v0.7.0 → the v1 engine → a custom gRPC server in front of an OpenAI-compatible vLLM. They expose vLLM parameters to internal teams and contributed optimisations upstream.
- **What happened (they report):** "Today, vLLM supports more than 50 different GenAI use cases at LinkedIn" and "runs on thousands of hosts". One tuning step "yielded a ~10% TPS improvement at 1.5 QPS"; the newer engines reached "~1245 tokens/sec under saturation … saving over 60 GPUs for this workload".
- **The surprise / cost:** "over 50% of requests share prefix tokens", so prefix caching pays off on self-hosted models too.
- **Still current?** Used in 2025.

#### B45. Sarvam AI with NVIDIA — latency targets for voice (vendor story)
- **Company / industry / country:** Sarvam AI · AI lab / startup · India
- **Tags:** self-hosting, inference optimisation, voice assistants, latency
- **Source:** https://developer.nvidia.com/blog/how-nvidia-extreme-hardware-software-co-design-delivered-a-large-inference-boost-for-sarvam-ais-sovereign-models/ · 18 Feb 2026 · **vendor story** (NVIDIA Technical Blog; co-written by NVIDIA and Sarvam engineers; promotes NVIDIA hardware)
- **The problem:** Serve Sarvam's own 30B and 100B models (which "support 22 Indian languages, English, math, and code") fast enough for voice agents.
- **What they built:** Service targets of "P95 … time to first token (TTFT): < 1000 ms" and "P95 … inter-token latency (ITL): < 15 ms"; kernel optimisations; prefill and decode served separately through the SGLang router; FP8 and FP4 quantization.
- **What happened (they report):** "a 4x speedup in inference performance on NVIDIA Blackwell over baseline NVIDIA H100 GPUs"; kernel work alone gave "a 1.26x improvement in overall token throughput per GPU".
- **The surprise / cost:** The 4x compares newer hardware plus tuned software against the H100 baseline, so it is not a like-for-like software gain. Numbers come from the hardware vendor's own blog.
- **Still current?** Used in 2026.

### Voice and customer support

#### B46. Airbnb — voice support without a generative model in the loop
- **Company / industry / country:** Airbnb · travel marketplace · USA
- **Tags:** voice assistants, classification, embeddings, rerank, latency
- **Source:** https://airbnb.tech/ai-ml/listening-learning-and-helping-at-scale-how-machine-learning-transforms-airbnbs-voice-support-experience/ · 3 Jun 2025 · eng blog (Yuanpei Cao, Heng Ji, Elaine Liu, Peng Wang, Tiantian Zhang and one more)
- **The problem:** Replace press-1-press-2 phone menus with a caller describing the issue in their own words, on noisy phone audio.
- **What they built:** Domain-tuned speech recognition → intent detection against a contact-reason taxonomy → help-article retrieval (embeddings) with an LLM-based re-ranker → the article sent by SMS/app, or hand-off to an agent. The spoken confirmation uses a "lightweight paraphrasing approach": summaries written in advance by UX writers, matched by nearest-neighbour search — a "finite-state solution".
- **What happened (they report):** Word error rate "from 33% to approximately 10%" ("Based on a sample of hundreds of clips"); "intent detection latency remains under 50ms on average"; retrieval "typically within 60ms"; paraphrase precision "exceeding 90%".
- **The surprise / cost:** The only LLM in the flow is the article re-ranker; what the caller hears is pre-written text. No self-resolution number is given.
- **Still current?** Used in 2025.

#### B47. PhonePe — customer-support automation
- **Company / industry / country:** PhonePe · payments / fintech · India
- **Tags:** customer support, voice assistants, summarisation, agent assist
- **Source:** https://tech.phonepe.com/how-ai-driven-automation-is-scaling-phonepes-customer-support-framework/ · 13 Jul 2026 · company tech blog (PhonePe Team) — reads as an overview, with no method detail
- **The problem:** Support at the scale of "400 million transactions a day".
- **What they built:** In-app self-service, voicebots and chatbots in several Indian languages, an "AI-Assist" that summarises a user's history for the human agent and suggests steps during the call, and support flows generated from natural-language operating procedures.
- **What happened (they report):** The system "independently resolves over 92% of customer queries"; "a customer satisfaction (CSAT) rate of 70%"; agent interactions shorter "by 30 to 50 seconds per conversation"; new-flow setup from "up to 30 days" to "just 5 days".
- **The surprise / cost:** 92% automated resolution sits beside a 70% CSAT, and the post does not say how either was measured or whether "resolved" means the customer was satisfied.
- **Still current?** Used in 2026.

#### B48. Zomato — support bot moved from GPT-4 to hosted Llama (vendor story)
- **Company / industry / country:** Zomato · food delivery · India
- **Tags:** customer support, model choice, cost, latency, guardrails
- **Source:** https://www.together.ai/blog/how-zomato-built-an-ai-customer-support-bot-that-doubled-customer-satisfaction · no date on the page · **vendor story** (Together AI customer story, adapted from a talk by Yuvraj Gagneja, Zomato AI, at The Fifth Elephant 2024)
- **The problem:** A support bot on closed models where "challenges with scaling costs and latency of larger models like GPT-4 pushed them to explore alternatives".
- **What they built:** Llama models served by the vendor, a "sub-10-second response times" target, and "a policy layer that validates LLM decisions against system data": "When the LLM suggests an escalation, it must tag it with a predefined reason", which is checked against order data.
- **What happened (the vendor reports):** "2x improvement in customer satisfaction and 75% reduction in response times".
- **The surprise / cost:** The LLM is not trusted to decide refunds or escalations alone — code checks its claim. No Zomato-authored engineering post on this was found.
- **Still current?** Used in 2024.

#### B49. Klarna — AI assistant, first-month press release
- **Company / industry / country:** Klarna · payments / buy-now-pay-later · Sweden
- **Tags:** customer support, cost, deployment at scale
- **Source:** https://www.klarna.com/international/press/klarna-ai-assistant-handles-two-thirds-of-customer-service-chats-in-its-first-month/ · 27 Feb 2024 · company press release (not an engineering post)
- **The problem:** Customer-service chat volume across its markets.
- **What they built:** An AI assistant handling service chats, "available in 23 markets, 24/7" and communicating "in more than 35 languages".
- **What happened (they report):** "2.3 million conversations, two-thirds of Klarna's customer service chats"; "the equivalent work of 700 full-time agents"; "a 25% drop in repeat inquiries"; errands resolved "in less than 2 mins compared to 11 mins previously"; "estimated to drive a $40 million USD in profit improvement to Klarna in 2024".
- **The surprise / cost:** These are first-month, self-reported numbers from a press release. Later news reports say Klarna brought human agents back for quality reasons; no Klarna-published source for that was opened, so it is not recorded here as a fact.
- **Still current?** Reported in 2024; later status not verified from a primary source.

### Evals and structured output

#### B50. GitHub — how Copilot models are evaluated
- **Company / industry / country:** GitHub (Microsoft) · developer tools · USA
- **Tags:** evals, CI gates, LLM-as-judge, model choice
- **Source:** https://github.blog/ai-and-ml/generative-ai/how-we-evaluate-models-for-github-copilot/ (opened via its redirect to blog.github.com) · 17 Jan 2025 · eng blog (Connor Adams, Klint Finley)
- **The problem:** Decide whether a new model is good enough to ship in Copilot.
- **What they built:** "We run more than 4,000 offline tests, most of them as part of our automated CI pipeline." Code tests: "around 100 containerized repositories that have passed a battery of CI tests" are deliberately broken and the model must fix them. Chat tests: "more than 1,000 technical questions", graded by a second LLM whose output humans audit. A proxy server lets them swap models without client changes.
- **What happened (they report):** "We also run these tests against our production models every day."
- **The surprise / cost:** Metrics conflict — higher latency can raise acceptance rate because users see fewer suggestions — so no single number decides.
- **Still current?** Used in 2025.

#### B51. Microsoft (ISE) — "100% of our outputs were valid JSON. 0% met the data contract."
- **Company / industry / country:** Microsoft (ISE / Frontier Company Engineering blog) · software · USA
- **Tags:** structured output, summarisation, evals, failure
- **Source:** https://devblogs.microsoft.com/ise/?p=16680 ("Separating Deterministic Extraction from AI Inference in Industrial Summarization") · 19 Jun 2026 · eng blog (Viktor Ciroski)
- **The problem:** Turn operational shift logs into structured summaries for dashboards and compliance.
- **What they built:** After a single big prompt failed, they marked every output field as either deterministic (copied from the source by code) or LLM-required, and built a four-pass pipeline: deterministic extraction, bounded model judgment, guarded merge, evidence mapping.
- **What happened (they report):** "The modular pipeline brought schema compliance from 0% to 47%." "These fixes brought compliance from 47% to 73%, then to 100%."
- **The surprise / cost:** Valid JSON is not the same as correct content; "over half the fields" never needed the LLM. Caveat they state: "all evaluation ran against synthetic logs" — 15 of them — "not real operational data".
- **Still current?** Used in 2026.

### Prompt injection incidents

#### B52. Supabase — MCP server and stored prompt injection
- **Company / industry / country:** Supabase · developer platform (database) · USA
- **Tags:** prompt injection, MCP, guardrails
- **Source:** https://supabase.com/blog/defense-in-depth-mcp · 16 Sep 2025 · eng blog (response to a researcher report)
- **The problem:** A security firm (General Analysis) published "Supabase MCP can leak your entire SQL database": an attacker stores instructions in a data field; when a developer's AI agent in Cursor reads that field through the MCP server, it follows them, reads private tables and writes them somewhere the attacker can see.
- **What they built:** "Read-only mode — preventing write queries entirely", "Project-scoped mode — limiting queries to a single project", and wrapping query results with warnings telling the model not to follow embedded instructions.
- **What happened (they report):** They say they know of no reported customer data leak via MCP.
- **The surprise / cost:** Their own verdict on the prompt-level warning: "guardrails alone aren't enough". The reported scenario worked on a database with Row Level Security enabled. They also recommend keeping manual approval of each tool call switched on, and warn about approval fatigue.
- **Still current?** Incident and response in 2025.

#### B53. Slack — Slack AI data-exfiltration report
- **Company / industry / country:** Slack (Salesforce) · collaboration software · USA
- **Tags:** prompt injection, RAG, incident response
- **Source:** https://slack.com/blog/news/slack-security-update-082124 · 21 Aug 2024 · company security notice
- **The problem:** A researcher's post of 20 August 2024 showed that, under some conditions, "a malicious actor with an existing account in the same Slack workspace could phish users for certain data" through Slack AI.
- **What they built:** Slack "deployed a patch to address the reported issue on August 20, 2024".
- **What happened (they report):** "no evidence at this time of unauthorized access to customer data".
- **The surprise / cost:** Slack's notice does not use the words "prompt injection" or name the researcher, and gives no technical detail. The mechanism is in the researcher's own write-up, which was not opened here.
- **Still current?** Incident in 2024.

#### B54. Microsoft — CVE-2025-32711 in Microsoft 365 Copilot ("EchoLeak")
- **Company / industry / country:** Microsoft · software · USA
- **Tags:** prompt injection, incident, RAG over email
- **Source:** https://msrc.microsoft.com/update-guide/vulnerability/CVE-2025-32711 · released 11 Jun 2025, last updated 20 Feb 2026 · vendor security advisory — opened in a browser
- **The problem (they report):** "Ai command injection in M365 Copilot allows an unauthorized attacker to disclose information over a network."
- **What happened (they report):** Max severity Critical, CVSS 3.1 base score 9.3; User Interaction: None; Privileges Required: None. Exploited: No. "This vulnerability has already been fully mitigated by Microsoft. There is no action for users of this service to take." Credited to Aim Labs (part of Aim Security).
- **The surprise / cost:** A Critical-rated injection flaw that needed no user interaction and no privileges. The advisory gives no mechanism; the name "EchoLeak" and the attack chain come from the researchers' write-up, which was not opened here.
- **Still current?** Fixed in 2025.

---

## Part C — Pairs that chose differently for the same problem

| Problem | Choice 1 | Choice 2 | Cards |
|---|---|---|---|
| Where to keep vectors | Notion: dedicated store, ended on turbopuffer | Instacart: pgvector inside Postgres; Figma: the OpenSearch they already ran; Yelp: no database, 8 MB in memory | A1, B29, B30, A2 |
| Code search for agents | Cursor: custom embedding model + index | Claude Code: glob/grep at run time | A4 |
| RAG retrieval | Anthropic: contextual embeddings + BM25 + rerank | Dropbox Dash: keyword IR + query-time chunking + rerank; LinkedIn: knowledge graph | B32, B31, A5 |
| One agent or many | Anthropic Research: lead + parallel subagents (+90.2%, 15× tokens) | Cognition: single-threaded agent, "Don't Build Multi-Agents" | B6, B7 |
| How many tools | Vercel d0: bash + files; Block: 30+ tools → 2; GitHub: 40 → 13; Vanta: load by domain | Stripe: 400+ MCP tools in one server, curated subsets per run | B3, B9, B5, B15, B16 |
| Text-to-SQL | Swiggy / Uber / Pinterest: RAG pipelines with curated metadata | Vercel: let the model read the semantic layer as files | A7, B1, B2, B3 |
| Prompt caching | ProjectDiscovery: restructure the prompt to maximise cache hits (7% → 84%) | Vanta: accept cache misses to load fewer tools (cost −48%) | B14, B15 |
| Enzyme → RTL migration | Slack: AST codemod + LLM (80%) | Airbnb: retry loops + huge context (97%) | B18 |
| LLM gateway | Uber: OpenAI-compatible Go service with PII redaction | Grab: reverse proxies with key types, cost showback | B25 |
| MCP inside a company | Pinterest: many small hosted servers + registry + review | Stripe: one central Toolshed; PhonePe: air-gapped servers from an internal store | A6, B16, B12 |
| Prompting or fine-tuning | Thumbtack moderation: prompting AUC 0.56 → fine-tuned 0.93; Mercari: 2B model beat GPT-3.5; Intercom: own reranker beat Cohere | Honeycomb, Uber, Swiggy: stayed on prompted commercial models | B38, B37, B33, B28, B1, A7 |
| LLM or smaller model | Thumbtack: embeddings + classifier beat prompting; Intercom: encoder for language detection; Airbnb voice: pre-written paraphrases | Grab: GPT-3.5 for data classification replaced regex | B39, B34, B46, B43 |
| Document parsing | Grab: train your own 1B vision model | Alan: OCR + off-the-shelf multimodal LLM + schema validation | B41, B42 |
| Support bots | Klarna / PhonePe: headline automation rates | DoorDash / Zomato: every answer or escalation checked by a second system | B49, B47, B26, B48 |

## Part D — Topic coverage

- **Tokens & cost control:** B6, B10, B13, B14, B15, B24, B12
- **Prompt caching:** B14, B15, B32, B23 (cache-miss bug), B44 (prefix caching on vLLM)
- **Structured output / extraction:** B27, B51, B37, B42, B43
- **Classification at scale:** B43, B39, B38, B34, B40
- **Text-to-SQL:** A7, B1, B2, B3, B4
- **Summarisation:** B51, B47 (agent-assist summaries) — thin; no strong primary summarisation case with numbers was found
- **Voice assistants:** B46, B45, B47, B35 (Apex Flash)
- **Model choice & routing:** B27, B12, B48, B50 — no primary post with a measured cheap-vs-strong router result was found
- **Embeddings & semantic search:** A3, A4, B36, B33, B30
- **Vector DB choice:** A1, A2, B29, B30
- **Ingestion / PDF parsing:** B41, B42, B30 (indexing cost)
- **RAG and advanced RAG:** A2, A5, B26, B31, B32, B33
- **Agents and tool design:** B3, B4, B5, B6, B7, B8, B9, B15
- **MCP adoption:** A6, B9, B10, B11, B12, B16, B19, B52
- **Context engineering & compaction:** A4, B7, B13, B10
- **Coding agents in engineering orgs:** B16, B17, B18, B19, B20
- **Evals:** B8, B50, B26, B22, B23, B34, B42, A7
- **Production (gateways, fallbacks, outages, latency, guardrails, incidents, cost spikes):** B21, B22, B23, B24, B25, B26, B27, B28, B52, B53, B54
- **Fine-tuning vs prompting:** B37, B38, B33, B35, B40, B41, B8
- **Self-hosting with vLLM:** B44 (vLLM), B45 (SGLang), B12 (self-hosted open-source models; engine not named)
- **Classic ML / small model beating an LLM:** B39, B34, B46, B36
- **Indian companies:** Swiggy (A7, B36), Razorpay (B19), PhonePe (B12, B47), Zerodha (B11), Flipkart (B40), Zomato (B48, vendor story), Sarvam (B45, vendor story)
- **Failures / rollbacks / incidents:** B20, B21, B22, B23, B24, B51, B52, B53, B54, plus the V1 failures inside A7 and B1

## Part E — Could not open (not used for any card)

- **Manus — "Context Engineering for AI Agents: Lessons from Building Manus"** (manus.im/blog/…): the domain did not resolve from this network (DNS error in both the fetch tool and the browser). Not used.
- **Razorpay — "Project Viveka: from 30-minute investigations to 90-second AI analysis"** (engineering.razorpay.com/project-viveka-…-e49ec9db2638): Medium returns "410 — The author deleted this Medium story." Not used.
- **Meesho — Gen AI voice bot post** (meesho.io/blog/leading-the-ai-revolution-in-e-commerce-…): the fetch tool got HTTP 403; in the browser the URL redirected to an unrelated landing page (meeshoaiservices.ai). The widely quoted figures (60,000 calls a day, 75% cost cut) were therefore not verified and are not used.
- **Freshworks — AWS Partner Network post on "CloudVerse"**: the page opened but the article body was cut off, so nothing could be verified. No Freshworks-authored engineering post on Freddy's LLM stack was found.
- **bytes.swiggy.com**: the custom domain timed out. The three Swiggy posts were read at the same Medium post IDs under medium.com/swiggy-bytes/… (same article, same author page).
- **Lease End — fine-tuning replaced by agentic RAG**: the only source is a YouTube talk (youtube.com/watch?v=4loPnxvWWhg); the video was not watched, so it is not used. This was the one "fine-tuning abandoned" lead found.
- **Aim Labs' EchoLeak write-up and PromptArmor's Slack AI write-up**: not located / not opened; cards B53 and B54 use only the vendors' own notices.
- **Claude Code "we tried a vector index and dropped it"**: the claim traces to a podcast interview with Boris Cherny, not opened. Card A4 uses only Anthropic's written post.
- **Klarna's later return to human agents**: only press coverage was seen; no Klarna-published source opened.
- **Honeycomb's original publication date**: the page shows only "Updated: August 26, 2024".
- **Not found at all (no primary source located):** a CRED engineering post on LLMs; a Zomato-authored engineering post on its support bot; a company post with measured results for routing between cheap and strong models; a company post about a provider outage seen from the customer side (fallback in action).

## Part F — Caveats on method

- Pages opened with the fetch tool are read by a small model that returns an extract; quotes were requested verbatim and are short. Before a card goes on the site, re-open the source and check the quoted number in place. Cards read directly in a browser: A6, A7, B2, B18 (Airbnb), B26, B36, B38, B40, B42, B54.
- Some numbers sit in images or tables that could not be read (Grab latency table, Swiggy metric tables); those cards say so.
- Pinterest's post says "As of January 2025" in a March 2026 article; it is copied as written.
- Vendor stories are marked in the source line: B45 (NVIDIA), B48 (Together AI). B3 (Vercel) and B10/B32 (Anthropic) are companies writing about their own products. B49 is a press release.


