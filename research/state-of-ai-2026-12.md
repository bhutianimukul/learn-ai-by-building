# State of AI engineering — source-of-truth notes (researched 2026-12-25)

Every fact below was read from the cited page on 2026-12-25 (IST). "Page date" = the date printed on the page or, for GitHub, the release/commit timestamp returned by the GitHub API. Where a page prints no date it is marked "undated, live on 2026-12-25". Nothing here is from memory; items that could not be opened are listed at the end under "Could not open".

---

## 1. MCP (Model Context Protocol)

### 1.1 Spec versions that exist
- Published revisions: `2024-11-05`, `2025-03-26`, `2025-06-18`, `2025-11-25`, `2026-07-28` (current/latest), plus a rolling `draft`. Source: https://modelcontextprotocol.io/llms.txt (undated index, live 2026-12-25); GitHub releases of the spec repo: `2025-11-25` published 2025-11-25, `2026-07-28-RC` published 2026-05-29, `2026-07-28` published 2026-07-28 — https://github.com/modelcontextprotocol/modelcontextprotocol/releases
- `https://modelcontextprotocol.io/specification/latest` serves the 2026-07-28 text. Its "Key Details" now read: "JSON-RPC message format · Stateless, self-contained requests · Per-request capability negotiation". Client features list only **Elicitation**; utilities list adds **Subscriptions** and **Caching**. Extensions named: Tasks, Skills over MCP, MCP Apps. Source: https://modelcontextprotocol.io/specification/latest
- Nothing newer than 2026-07-28 is released. The `draft` changelog (changes since 2026-07-28) has only two items: (a) Client ID Metadata Document reference bumped from IETF draft `-00` to `-03`; (b) the optional `_meta` field restored on `CreateMessageRequestParams`, `ElicitRequestFormParams`, `ElicitRequestURLParams`, `ElicitResult`, `ListRootsResult` (accidentally dropped in 2026-07-28, issue #3468). Source: https://modelcontextprotocol.io/specification/draft/changelog

### 1.2 What changed, revision by revision
**2025-06-18 (vs 2025-03-26)** — https://modelcontextprotocol.io/specification/2025-06-18/changelog
- Removed JSON-RPC batching. Added structured tool output (`structuredContent`, `outputSchema`). Added elicitation. Added resource links in tool results.
- Auth: MCP servers classified as OAuth Resource Servers (protected resource metadata); clients MUST implement Resource Indicators (RFC 8707).
- HTTP: negotiated version must be sent in the `MCP-Protocol-Version` header on every request after init.
- Schema: `_meta` on more types, `title` field for display names, `context` on completion requests. Lifecycle SHOULD→MUST.

**2025-11-25 (vs 2025-06-18)** — https://modelcontextprotocol.io/specification/2025-11-25/changelog
- Auth: OpenID Connect Discovery support; incremental scope consent via `WWW-Authenticate` (SEP-835); OAuth Client ID Metadata Documents become the recommended registration mechanism (SEP-991); RFC 9728 alignment (SEP-985).
- Icons on tools/resources/prompts (SEP-973); tool-name guidance (SEP-986); JSON Schema 2020-12 as default dialect (SEP-1613).
- Elicitation: URL mode (SEP-1036), richer enums (SEP-1330), default values (SEP-1034).
- Sampling gains `tools` / `toolChoice` (SEP-1577).
- Experimental **tasks** (SEP-1686). SSE polling: servers may disconnect at will (SEP-1699). Input-validation errors should be tool-execution errors, not protocol errors (SEP-1303). Invalid `Origin` → HTTP 403.
- Still had: `initialize` handshake, `Mcp-Session-Id`, GET SSE stream, server→client requests.

**2026-07-28 (vs 2025-11-25)** — https://modelcontextprotocol.io/specification/2026-07-28/changelog
- CONFIRMED: "Make MCP stateless: remove the `initialize`/`notifications/initialized` handshake. Every request now carries its protocol version and client capabilities in `_meta`" (SEP-2575).
- CONFIRMED: protocol-level sessions and the `Mcp-Session-Id` header removed from Streamable HTTP; list endpoints no longer vary per connection; cross-call state uses explicit server-minted handles passed as ordinary tool arguments (SEP-2567).
- New mandatory RPC `server/discover` (versions, capabilities, identity). Optional for clients; used as the stdio back-compat probe.
- HTTP GET endpoint and `resources/subscribe`/`unsubscribe` replaced by `subscriptions/listen` (one long-lived POST response stream; opt-in types `toolsListChanged`, `promptsListChanged`, `resourcesListChanged`, `resourceSubscriptions`).
- Removed: `ping`, `logging/setLevel`, `notifications/roots/list_changed`. Log level is per request via `_meta["io.modelcontextprotocol/logLevel"]`.
- Removed: SSE resumability (`Last-Event-ID`, event IDs). A broken stream loses the in-flight request; client re-issues with a new id.
- **MRTR (Multi Round-Trip Requests, SEP-2322)** replaces server-initiated requests (`roots/list`, `sampling/createMessage`, `elicitation/create`): server returns `resultType: "input_required"` with `inputRequests`; client retries the original request with `inputResponses` (+ opaque `requestState`).
- Every result now has a required `resultType` (`"complete"` | `"input_required"`); absent = `"complete"` for old servers.
- Tasks moved out of core into extension `io.modelcontextprotocol/tasks` (SEP-2663): poll `tasks/get`, new `tasks/update`, no `tasks/list`, no blocking `tasks/result`.
- HTTP: required headers `Mcp-Method` and `Mcp-Name` on POSTs, plus `x-mcp-header` schema annotation → `Mcp-Param-*` headers (SEP-2243).
- Caching: `ttlMs` + `cacheScope` (`public`/`private`) required on `server/discover`, `tools/list`, `prompts/list`, `resources/list`, `resources/read`, `resources/templates/list` results (SEP-2549). Tools SHOULD be returned in deterministic order (helps LLM prompt-cache hits).
- Tools: `inputSchema`/`outputSchema` accept any JSON Schema 2020-12 keyword; `structuredContent` may be any JSON value (SEP-2106).
- Errors: resource-not-found `-32002` → `-32602`; new reserved range `-32020..-32099`: `-32020 HeaderMismatch`, `-32021 MissingRequiredClientCapability`, `-32022 UnsupportedProtocolVersion`.
- Auth: `iss` parameter validation (RFC 9207, SEP-2468); `application_type` required in DCR (SEP-837); credentials keyed by issuer (SEP-2352); **Dynamic Client Registration (RFC 7591) deprecated** in favour of Client ID Metadata Documents.
- **Deprecated (still work, ≥12-month window): Roots, Sampling, Logging** (SEP-2577); HTTP+SSE transport; `includeContext` values.
- OpenTelemetry trace context keys in `_meta` (`traceparent`, `tracestate`, `baggage`) (SEP-414). `extensions` field on capabilities.

### 1.3 Lifecycle / versioning now
- "There is no negotiation handshake. Every request carries its protocol version, and the server accepts or rejects each request independently." Terms: **Modern** = 2026-07-28+, **Legacy** = 2025-11-25 and earlier (`initialize`), **Dual-era** = both. Source: https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning
- Statelessness rule: "An open connection, such as a STDIO process, is not a conversation or session." State spanning requests "MUST be referenced by an explicit identifier the client passes on each request." Source: https://modelcontextprotocol.io/specification/2026-07-28/basic
- Compatibility matrix (same page): Modern client ↔ Legacy server **fails**; Legacy client ↔ Modern-only server **fails** ("Legacy clients have no fall-forward mechanism"); dual-era on either side works.

### 1.4 Transports
- **stdio** (https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/stdio): newline-delimited JSON-RPC, no embedded newlines; server MUST NOT write non-MCP to stdout and MUST NOT write JSON-RPC *requests* to stdout; all metadata lives in `_meta` (no header layer); cancel with `notifications/cancelled`; shutdown by closing stdin; on crash the client restarts and retries (stateless). Dual-era clients SHOULD probe with `server/discover` and fall back to `initialize` on any non-modern error or timeout.
- **Streamable HTTP** (https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http): single endpoint, **POST only** (GET/DELETE → 405); every message its own POST; `Accept: application/json, text/event-stream`; response is one JSON object or an SSE stream scoped to that request; closing the SSE stream = cancellation; no `Mcp-Session-Id`, no `Last-Event-ID`; servers MUST validate `Origin` (403 on invalid); headers must match body or `400` + `-32020`.
- HTTP+SSE (2024-11-05) is Deprecated.

### 1.5 Minimal request/response today (copied from the spec)
`server/discover` request — https://modelcontextprotocol.io/specification/2026-07-28/server/discover
```json
{
  "jsonrpc": "2.0",
  "id": "discover-1",
  "method": "server/discover",
  "params": {
    "_meta": {
      "io.modelcontextprotocol/protocolVersion": "2026-07-28",
      "io.modelcontextprotocol/clientInfo": { "name": "ExampleClient", "version": "1.0.0" },
      "io.modelcontextprotocol/clientCapabilities": {}
    }
  }
}
```
Response:
```json
{
  "jsonrpc": "2.0",
  "id": "discover-1",
  "result": {
    "resultType": "complete",
    "supportedVersions": ["2026-07-28"],
    "capabilities": { "tools": {}, "resources": {} },
    "_meta": {
      "io.modelcontextprotocol/serverInfo": { "name": "ExampleServer", "version": "1.0.0" }
    },
    "instructions": "This server provides weather and resource utilities.",
    "ttlMs": 3600000,
    "cacheScope": "public"
  }
}
```
`tools/call` over HTTP — https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http
```http
POST /mcp HTTP/1.1
Host: example.com
Content-Type: application/json
Accept: application/json, text/event-stream
MCP-Protocol-Version: 2026-07-28
Mcp-Method: tools/call
Mcp-Name: get_weather

{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "get_weather",
    "arguments": { "location": "Seattle, WA" },
    "_meta": {
      "io.modelcontextprotocol/protocolVersion": "2026-07-28",
      "io.modelcontextprotocol/clientInfo": { "name": "ExampleClient", "version": "1.0.0" },
      "io.modelcontextprotocol/clientCapabilities": {}
    }
  }
}
```
Result — https://modelcontextprotocol.io/specification/2026-07-28/server/tools
```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "result": {
    "resultType": "complete",
    "content": [
      { "type": "text", "text": "Current weather in New York:\nTemperature: 72°F\nConditions: Partly cloudy" }
    ],
    "isError": false
  }
}
```
`tools/list` result tail now carries `"nextCursor": "...", "ttlMs": 300000, "cacheScope": "public"` (same page).
Version error — https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning
```json
{ "jsonrpc": "2.0", "id": 1,
  "error": { "code": -32022, "message": "Unsupported protocol version",
             "data": { "supported": ["2026-07-28", "2025-11-25"], "requested": "1900-01-01" } } }
```
MRTR interim result (server needs user input) — https://modelcontextprotocol.io/specification/2026-07-28/server/tools
```json
{ "jsonrpc": "2.0", "id": 2,
  "result": {
    "resultType": "input_required",
    "inputRequests": {
      "github_login": { "method": "elicitation/create",
        "params": { "mode": "form", "message": "Please provide your GitHub username",
          "requestedSchema": { "type": "object", "properties": { "name": { "type": "string" } }, "required": ["name"] } } } },
    "requestState": "eyJsb2NhdGlvbiI6Ik5ldyBZb3JrIn0..." } }
```
Client retries `tools/call` with a NEW id, the original params, plus `"inputResponses": { "github_login": { "action": "accept", "content": { "name": "octocat" } } }` and the same `requestState`.
Stateful tools: no session, so return a handle (`{"basket_id": "bsk_a1b2c3"}`) from a creation tool and take it as an argument later (same page, "Stateful Tools").

### 1.6 SDKs, Inspector, registry (GitHub API, read 2026-12-25)
- Python `mcp`: latest **v2.4.1** (2026-12-21). **v2.0.0 shipped 2026-07-28**: "supports the 2026-07-28 revision … and serves every earlier revision from the same server. `pip install mcp` now installs 2.x." "`FastMCP` is now `MCPServer`, and there is a first-class `Client`" (replaces transport + `ClientSession` + `initialize()`). v1.x (last v1.30.0, 2026-09-07) is security-fix-only; pin `mcp>=1.28,<2` if not migrating. Docs: https://py.sdk.modelcontextprotocol.io/ . Source: https://github.com/modelcontextprotocol/python-sdk/releases/tag/v2.0.0
- TypeScript SDK: latest **v2.6.0** (2026-12-17), split into `@modelcontextprotocol/server`, `@modelcontextprotocol/server-legacy`, etc.; v1 line still patched (**1.32.3**, 2026-12-17). Source: https://github.com/modelcontextprotocol/typescript-sdk/releases
- MCP Inspector: latest **2.20.0** (2026-12-18); a 1.x line still gets patches (1.0.9, 2026-12-11). Repo description: "Deterministic testing tools for MCP servers". Now has web, CLI, TUI clients and `mcpdo`. Each server has a `protocolEra` of `legacy` (**default**: plain `initialize`), `auto` (probe `server/discover`, fall back) or `modern` (pin 2026-07-28); flag `--protocol-era <legacy|auto|modern>`. Sources: https://github.com/modelcontextprotocol/inspector/releases , https://modelcontextprotocol.io/docs/2026-07-28/tools/inspector/protocol-eras
- MCP Registry: repo `modelcontextprotocol/registry`, latest **v1.8.42** (2026-12-24). Docs: https://modelcontextprotocol.io/registry/about . Source: https://github.com/modelcontextprotocol/registry/releases

### 1.7 How to recognise an outdated MCP tutorial
Out of date (pre-2026-07-28) if it: sends `initialize` then `notifications/initialized`; mentions `Mcp-Session-Id`, HTTP DELETE to end a session, or a GET SSE stream; uses `from mcp.server.fastmcp import FastMCP` / `ClientSession(...).initialize()` (v1 Python API); has the server call the client (`sampling/createMessage`, `elicitation/create`, `roots/list` as requests, `ctx.elicit()` without MRTR); calls `ping`, `logging/setLevel`, `resources/subscribe`; uses `tasks/result` or `tasks/list`; results lack `resultType`; relies on Dynamic Client Registration; uses the HTTP+SSE transport (`/sse` + `/messages` endpoints); JSON-RPC batching (removed 2025-06-18). Legacy servers still interoperate with dual-era clients, so old code runs — it just isn't what the current spec describes.

---

## 2. Frontier and open models (Dec 2026)

### 2.1 Anthropic — https://platform.claude.com/docs/en/about-claude/models/overview (undated, live 2026-12-25)
| Model | API ID | Context | Max output | In / Out $ per MTok | Knowledge cutoff | Default effort |
|---|---|---|---|---|---|---|
| Claude Fable 5.2 | `claude-fable-5-2` | 1M | 128K | 8 / 40 | Jun 2026 | high |
| Claude Opus 5.6 | `claude-opus-5-6` | 1M | 128K | 4 / 20 | Oct 2026 | medium |
| Claude Sonnet 5.6 | `claude-sonnet-5-6` | 1M | 128K | 2 / 10 | Oct 2026 | medium |
| Claude Haiku 5.5 | `claude-haiku-5-5` | 1M | 128K | 0.10 / 0.50 (prompts ≤100K tok); 0.50 / 2.50 (>100K) | Jun 2026 | medium |
- Docs' guidance: "start with Claude Opus 5.6 for most workloads"; Fable 5.2 "for demanding reasoning and long-horizon agentic work". Claude Mythos 5.2 = same price as Fable 5.2, limited availability (verification programs).
- Thinking is "Adaptive (always on)" for Fable/Opus/Sonnet, steered by `effort`; manual `budget_tokens` extended thinking "is deprecated on Claude Opus 4.6 and Claude Sonnet 4.6 and not accepted on later models".
- Model IDs are dateless pinned snapshots from the 4.6 generation on. 1M context at standard price for 4.6+ (Haiku 5.5 is the exception, tiered at 100K).
- Older but still listed: Fable 5.1 / 5 ($10/$50), Opus 5.5 ($4/$20), Opus 5 / 4.8 / 4.7 / 4.6 / 4.5 ($5/$25), Sonnet 5.5 / 5 ($2/$10), Sonnet 4.6 ($3/$15), Haiku 4.5 ($1/$5). Retired on the first-party API: Opus 4.1, Opus 4, Sonnet 4.5, Sonnet 4.
- **Prompt caching** (https://platform.claude.com/docs/en/about-claude/pricing): 5-min write = 1.25× base input; 1-hour write = 2×; cache read = 0.025× on Fable/Mythos 5.2 & 5.1, 0.05× on Opus 5.6/5.5 and Sonnet 5.6/5.5, 0.1× on all other models. Concretely: Fable 5.2 write $10 (5m) / $16 (1h), read $0.20; Opus 5.6 write $5 / $8, read $0.20; Sonnet 5.6 write $2.50 / $4, read $0.10; Haiku 5.5 (≤100K) write $0.125 / $0.20, read $0.01.
- Batch API = 50% off; `inference_geo: "us"` = 1.1×; fast mode (up to 2.5× output speed) Fable 5.2 $16/$80, Opus 5.6 $8/$40; web search $10 per 1,000 searches; web fetch free; no free API tier (min $5 credit). Same pricing page.
- **Token counting**: `POST https://api.anthropic.com/v1/messages/count_tokens`; "free to use" with its own RPM limits; "The token count is an **estimate**". The page documents no local/offline tokenizer — counting is done by the API with the `model` you pass. "Claude 4.7 and later models … use a newer tokenizer. The same input text produces approximately 30 percent more tokens than on earlier models." 1M tokens ≈ 555k words on the current tokenizer. Source: https://platform.claude.com/docs/en/build-with-claude/token-counting

### 2.2 OpenAI — https://developers.openai.com/api/docs/models and https://developers.openai.com/api/docs/pricing (undated, live 2026-12-25)
| Model | ID | Context | Max out | In / cached in / Out $ per 1M |
|---|---|---|---|---|
| GPT-6.3 Astra | `gpt-6.3-astra` | 1.05M | 128K | 8 / 0.40 / 40 |
| GPT-6.2 Sol | `gpt-6.2-sol` | 1.05M | 128K | 2 / 0.10 / 10 |
| GPT-6.1 Terra | `gpt-6.1-terra` | 1.05M | 128K | 1 / 0.05 / 5 |
| GPT-6 Luna | `gpt-6-luna` | 1.05M | 128K | 0.10 / 0.01 / 0.50 |
- Still priced: gpt-5.6-sol/terra/luna, gpt-5.5, gpt-5.4 (+mini/nano), gpt-5.2, gpt-5.1, gpt-4.1, gpt-4o, and `gpt-5.3-codex` ($1.75 / $0.175 / $14). Long-context (>272K input) rates are higher. Batch ≈ half price.
- **Codex models** (https://learn.chatgpt.com/docs/models, redirected from developers.openai.com/codex/models): Codex recommends the same four GPT-6 models; the page lists no Codex-specific model. Reasoning levels: Light(low), Medium, High, Extra High, Max, Ultra ("Ultra uses subagents").
- **Responses vs Chat Completions** (https://developers.openai.com/api/docs/guides/migrate-to-responses): "While Chat Completions remains supported, Responses is recommended for all new projects." No sunset date for Chat Completions. "The Assistants API was officially sunset on August 26, 2026, and is no longer available."
- Open weights on Hugging Face: `openai/gpt-oss-120b` and `gpt-oss-20b` (created 2025-08-04) remain the newest open LLM weights from OpenAI. config.json: MoE 128 experts / 4 per token, 36 layers, alternating `sliding_attention` (window 128) and `full_attention`, GQA (64 heads / 8 KV), context 131,072. Source: https://huggingface.co/openai/gpt-oss-120b/blob/main/config.json

### 2.3 Google Gemini — https://aistudio.google.com/docs/models and https://aistudio.google.com/docs/pricing (ai.google.dev/gemini-api/docs now 301-redirects there; undated)
| Model | ID | Context / out | In / Out / cache $ per 1M | Free tier |
|---|---|---|---|---|
| Gemini Carbon | `gemini-4-carbon` | 1M / 64K | 4 / 20 / 0.20 | No |
| Gemini Neon | `gemini-4-neon` | 1M / 64K | 3 / 15 / 0.15 | No |
| Gemini Helium | `gemini-helium` | 1M / 64K | 1.50 / 7.50 / 0.075 | Yes |
| Gemini 4 Hydrogen | `gemini-4-hydrogen` | n/s | 1.50 / 7.50 / 0.075 | Yes |
| Gemini 3.8 Flash | `gemini-3.8-flash` | n/s | 0.75 / 3.75 / 0.075 (doubles 2027-01-01) | Yes |
| Gemini 3.5 Flash-Lite | `gemini-3.5-flash-lite` | n/s | 0.30 / 2.50 / 0.03 | Yes |
- Deprecated/shut down: `gemini-2.5-pro` and `gemini-2.5-flash` deprecated (routed to 3.8-flash / 3.5-flash-lite); `gemini-4-argon` deprecated (routes to carbon from 2026-12-15); `gemini-2.0-flash` and `gemini-3-pro-preview` shut down.
- Open weights: **Gemma 4** family on Hugging Face (sizes E2B, E4B, 12B, 31B; QAT builds created 2026-05-29 → 2026-06-05). Source: https://huggingface.co/api/models?search=gemma-4&author=google

### 2.4 Meta Llama
- The **Llama line has not had a new LLM since Llama 4** (Scout 17B-16E, Maverick 17B-128E; created 2025-04-01/04; MoE with 16 / 128 experts per the model names). Nothing newer exists in the `meta-llama` org as of 2026-12-25. Source: https://huggingface.co/api/models?author=meta-llama&sort=createdAt
- Meta's 2026 open weights ship under the **Muse** name in a different org, `meta-models`: **Muse Spark Open 816B-A42B** (2026-10-15; MoE 816B total / 42B active; gated GQA, 3:1 sliding-window : global attention; 1,048,576 context; "Muse Model License") and **Muse Glimmer 1.5 30B** (HF repo created 2026-12-10, gallery dates it 2026-12-18; 29.6B dense; Apache-2.0; context raised from 131,072 to 1,048,576; GGUF/NVFP4/INT4/ExecuTorch builds). Sources: https://sebastianraschka.com/llm-architecture-gallery/models/muse-spark-open-816b-a42b/ , https://sebastianraschka.com/llm-architecture-gallery/models/muse-glimmer-1-5-30b/ , https://huggingface.co/api/models?author=meta-models (Meta's own model cards were not opened directly — treat licence/param details as second-hand via Raschka's fact sheets.)
- llama.com/docs now 301s to developer.meta.com → dev.meta.ai, which did not resolve (see "Could not open").

### 2.5 DeepSeek — https://api-docs.deepseek.com/quick_start/pricing (undated; references a Dec 14 2026 update)
| API ID | Backing model | Context / max out | $ per 1M: cache-hit in / cache-miss in / out (peak) |
|---|---|---|---|
| `deepseek-flash` | DeepSeek-V4.1-Flash-1214 | 1M / 384K | 0.006 / 0.30 / 1.20 |
| `deepseek-v4-pro` | DeepSeek-V4-Pro-0813 | 1M / 384K | 0.044 / 1.32 / 3.96 |
- Off-peak = half of peak. Legacy `deepseek-v4-flash` retired (served by V4.1-Flash).
- Open weights, MIT (https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214, created 2026-12-12, 763B params). config.json: MoE 384 routed + 1 shared experts, 6 per token; MLA-style low-rank attention (`q_lora_rank`, `qk_rope_head_dim`, single KV head); **sparse attention with an indexer** (`index_topk=512`, `index_n_heads`, `sliding_window=128`); `engram_vocab_size` and `dspark_*` fields (purpose not documented on the model card — do not explain these in a lesson without the paper); `max_position_embeddings=1048576`; experts stored as FP4. V4-Pro-0813: 61 layers, hidden 7168, `index_topk=1024`. Sources: https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214/blob/main/config.json , https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro-0813/blob/main/config.json

### 2.6 Qwen (Alibaba)
- API (https://www.alibabacloud.com/help/en/model-studio/models, last updated Dec 22 2026): `qwen4-max` (complex reasoning/coding), `qwen3.7-plus`, `qwen3.8-flash`. Prices/context not on that page.
- Open weights: **Qwen4-35B-A3B** (created 2026-12-03, Apache-2.0) — "Gated DeltaNet linear attention with Qwen Sparse Attention", MoE 256 experts (8 routed + 1 shared active), 35B total / 3B active, 40 layers, native context 1,048,576. config.json `layer_types` = 3 × `linear_attention` then 1 × `full_attention` (`full_attention_interval: 4`), plus `indexer_*` fields and a 1-layer MTP (multi-token prediction) head. Sources: https://huggingface.co/Qwen/Qwen4-35B-A3B , …/blob/main/config.json
- Qwen3.8-27B (2026-08-05; dense, 64 layers, same 3:1 linear:full pattern, context 262,144) and Qwen3.8-2.4T-A95B (2026-08-08; MoE 512 experts / 10 per token, 92 layers, 262,144). Architecture class name is `Qwen3_5…`; the Gated-DeltaNet hybrid first shipped in Qwen3-Next 80B-A3B (2025-09-09) and became the main Qwen line with Qwen3.5 (2026-02-16) — see §6.3. Sources: https://huggingface.co/Qwen/Qwen3.8-27B/blob/main/config.json , https://huggingface.co/Qwen/Qwen3.8-2.4T-A95B/blob/main/config.json

### 2.7 Moonshot Kimi — https://platform.kimi.ai/docs/pricing/chat (platform.moonshot.ai redirects here; undated)
- API IDs: `kimi-k3.2-flash` (pricing "contact sales"), `kimi-k3.1-pro`, `kimi-k3` — all 1,048,576 context; K2 series 262,144. Price cells did not render in the fetched page. Batch = 60% of standard; automatic context caching, 5-min TTL.
- Open weights **Kimi-K3.1-Pro** (created 2026-11-02; custom "Kimi K3.1 Pro License"): MoE **2.8T total / 104B active**, 93 layers = **69 KDA (Kimi Delta Attention) + 24 Gated DSA** layers (DSA replaced K3's full-attention Gated MLA layers), 896 experts / 16 per token + 2 shared, context 1M, MXFP4 weights via QAT. Source: https://huggingface.co/moonshotai/Kimi-K3.1-Pro
- Kimi-K3 (2026-06-13): same 93-layer `kimi_linear` text stack — KDA layers with full-attention (MLA, `mla_use_nope`) every 4th layer. Kimi-Linear-48B-A3B (2025-10-30) is the original KDA release: 27 layers, 20 KDA + 7 full-attention MLA. Sources: https://huggingface.co/moonshotai/Kimi-K3/blob/main/config.json , https://huggingface.co/moonshotai/Kimi-Linear-48B-A3B-Instruct/blob/main/config.json

### 2.8 Mistral — https://docs.mistral.ai/getting-started/models/models_overview/ (undated)
- Featured: Mistral Large 4, Mistral Small 4, Mistral 5 Flash and Mistral 5 Nano (open-weight MoE). Deprecated: Mistral Large 3 `mistral-large-2512` (retires 2027-04-30), `codestral-2508` (retires 2026-12-31). Prices not on that page.
- Open weights **Mistral-Large-4-1T-A52B** (created 2026-09-30): 72 layers, `indexed_attention` layers (top-k indexer, `index_topk=2048`), MLA-style `kv_lora_rank=512`, MoE 128 routed experts / 4 per token, context 1,048,576. Source: https://huggingface.co/mistralai/Mistral-Large-4-1T-A52B/blob/main/config.json
- Preview repos created 2026-12-16: `mistralai/NemoChonk-Nano-95B-A7B-Preview`, `NemoChonk-Flash-422B-A24B-Preview` (config not readable — gated).

### 2.9 Other open models worth naming (same HF API reads)
- **Z.ai GLM-5.4** (2026-12-01): `GlmLoopForConditionalGeneration` — a **looped transformer**: `loop_prelude_layers=26`, `loop_layers=28`, `loop_cycles=2`, `loop_coda_layers=24`; indexed sparse attention; MoE 256 experts / 8 per token; 1M context. Source: https://huggingface.co/zai-org/GLM-5.4/blob/main/config.json
- **MiniMax-M3** (2026-06-02): block-sparse attention (`sparse_topk_blocks=16`, block 128) + MoE 128 experts / 4 per token, 60 layers, 1M context. Source: https://huggingface.co/MiniMaxAI/MiniMax-M3/blob/main/config.json
- Pattern across 2026 open frontier models: **MoE everywhere, 1M-token context, and sub-quadratic attention** (linear-attention hybrids at 3:1, or top-k "indexer" sparse attention) with a few full-attention layers kept.

---

## 3. Coding agents

### 3.1 Claude Code — docs at https://code.claude.com/docs (index: https://code.claude.com/docs/llms.txt; undated, live 2026-12-25)
- Version: **v2.1.358** (2026-12-24). Source: https://github.com/anthropics/claude-code/releases
- **Agentic loop**: "three phases: **gather context**, **take action**, and **verify results**"; "Claude Code is the layer around the model that provides the tools and manages the context the model sees. This surrounding layer is what the term agentic harness refers to." Sessions are saved as plaintext JSONL under `~/.claude/projects/` (enables rewind/resume/fork) and edited files are snapshotted (checkpoints). Source: https://code.claude.com/docs/en/how-claude-code-works
- **Compaction**: "Claude Code compacts automatically as you approach the auto-compact window"; `/compact` "replaces the conversation with a structured summary"; "The summary keeps your requests and key code snippets, but detailed instructions from early in the conversation may be lost. Put persistent rules in CLAUDE.md." Steer it with a "Compact Instructions" section in CLAUDE.md or `/compact focus on …`. If context refills immediately, auto-compaction stops with a thrashing error. Docs example: 22,225 tokens before → 10,195 after (incl. a 1,725-token summary). What survives: startup content reloads; root CLAUDE.md and un-scoped `.claude/rules/`; skill bodies are re-added (truncated to a per-skill cap); path-scoped rules and nested CLAUDE.md can be summarised away; `SessionStart` hooks with matcher `compact` re-inject context. Hooks `PreCompact` / `PostCompact` exist. Sources: https://code.claude.com/docs/en/context-window , https://code.claude.com/docs/en/how-claude-code-works
- **Memory**: two mechanisms — **CLAUDE.md** files (you write; "Claude can also read a repository's `AGENTS.md` files in place of CLAUDE.md"), and **auto memory** ("notes Claude writes itself based on your corrections and preferences"), loaded "up to the first 200 lines or 25KB of `MEMORY.md`". `.claude/rules/` with optional `paths:` frontmatter for path-scoped rules. Subagents can have their own persistent memory. Source: https://code.claude.com/docs/en/memory
- **Skills**: a folder with `SKILL.md` (YAML frontmatter + markdown); `description` decides auto-loading; invoked by Claude or `/skill-name`. "Claude Code skills follow the Agent Skills open standard (https://agentskills.io), which works across multiple AI tools." Older custom commands (`.claude/commands/*.md`) still exist and the docs show converting one to a skill (`.claude/skills/deploy/SKILL.md`, "the folder name becomes the command"). Frontmatter controls include `disable-model-invocation: true`, running a skill in a subagent, dynamic context injection (shell). Scopes: enterprise, `~/.claude/skills/`, `.claude/skills/`, plugins. Source: https://code.claude.com/docs/en/skills
- **Hooks**: 35 lifecycle events documented, including `SessionStart`, `UserPromptSubmit`, `PreToolUse` ("Can block it"), `PermissionRequest`, `PermissionDenied`, `PostToolUse`, `PostToolUseFailure`, `PostToolBatch`, `SubagentStart`/`SubagentStop`, `Stop`, `PreCompact`/`PostCompact`, `InstructionsLoaded`, `ConfigChange`, `FileChanged`, `WorktreeCreate`, `Elicitation`, `SessionEnd`. Matchers by tool name (`Bash`, `Edit|Write`, `mcp__.*`). Hooks also run inside subagents. Source: https://code.claude.com/docs/en/hooks
- **Subagents**: "Each subagent runs in its own context window with a custom system prompt, specific tool access, and your permission rules." Built-ins include `Explore`, `Plan`, `general-purpose`; Explore/Plan "start without your CLAUDE.md files and the git status snapshot". Parallel options compared at https://code.claude.com/docs/en/agents : subagents, agent view (background agents), agent teams, dynamic workflows, projects; worktree isolation. Source: https://code.claude.com/docs/en/sub-agents
- **Sandboxing**: "Bash sandboxing runs on macOS, Linux, and WSL2"; enable with `/sandbox`; Linux needs `bubblewrap` and `socat`; two modes — sandbox with regular permissions (default) or with **auto-allow**. Separate from **auto mode**, "a permission mode in which a classifier reviews Claude's actions". Sources: https://code.claude.com/docs/en/sandboxing , https://code.claude.com/docs/en/sandbox-setup
- MCP tool definitions are "deferred by default and loaded on demand via tool search". Plugins bundle skills/hooks/MCP/subagents; plugin evals via `claude plugin eval`.

### 3.2 Claude Agent SDK — https://code.claude.com/docs/en/agent-sdk/overview (platform.claude.com/docs/en/agent-sdk/overview 307-redirects here)
- "The Agent SDK gives you the same tools, agent loop, and context management that power Claude Code." Python **v0.2.205** (2026-12-24, https://github.com/anthropics/claude-agent-sdk-python/releases); TypeScript **v0.3.358** (2026-12-24, https://github.com/anthropics/claude-agent-sdk-typescript/releases).
- Docs distinguish four things: Agent SDK (you run the loop as a library), the CLI (`claude -p --output-format json`), the Client SDK (raw Claude API; write the tool loop yourself or use the beta tool runner), and **Claude Managed Agents** (Anthropic-hosted harness; $0.08 per session-hour + tokens — https://platform.claude.com/docs/en/about-claude/pricing).

### 3.3 OpenAI Codex CLI — https://github.com/openai/codex ; docs https://developers.openai.com/codex (model page redirects to https://learn.chatgpt.com/docs/models)
- Latest stable **rust-v0.180.0** (2026-12-23); 0.181.0 alphas daily. Install: `npm install -g @openai/codex` or `brew install --cask codex`. Source: https://github.com/openai/codex/releases
- **"Unrolling the Codex agent loop"** — Michael Bolin, OpenAI, **January 23, 2026**, https://openai.com/index/unrolling-the-codex-agent-loop/ . Key points: the loop builds a prompt → samples the model → runs tool calls → appends results, until the model emits an assistant message. Uses the **Responses API** over SSE (endpoint configurable). Prompt = `instructions` + `tools` + `input` (sandbox/permission messages, developer config, aggregated AGENTS.md, environment context, then the user message). **Prompt caching needs an exact prefix match**, so static content goes first; changing tools/model/sandbox/cwd mid-conversation causes misses, so Codex appends new messages instead of editing old ones. Codex does **not** use `previous_response_id` (stateless requests, supports Zero Data Retention; reasoning carried as encrypted content). Compaction via the `/responses/compact` endpoint, triggered when `auto_compact_limit` is exceeded.

### 3.4 OpenAI Agents SDK — https://openai.github.io/openai-agents-python/
- Python **v0.30.0** (2026-12-24); a `v1.0.0-alpha.7` pre-release exists (2026-12-14). JS `@openai/agents@0.25.0` (2026-12-21). Sources: https://github.com/openai/openai-agents-python/releases , https://github.com/openai/openai-agents-js/releases
- Primitives: agents, handoffs / agents-as-tools, guardrails, function tools, MCP tools, sessions, human-in-the-loop, tracing, sandbox agents, realtime/voice. `pip install openai-agents`.
```python
from agents import Agent, Runner
agent = Agent(name="Assistant", instructions="You are a helpful assistant")
result = Runner.run_sync(agent, "Write a haiku about recursion in programming.")
print(result.final_output)
```

---

## 4. Frameworks

- **LangChain** — `langchain==1.7.1` (2026-12-21), https://github.com/langchain-ai/langchain/releases . Repo tagline: "The agent engineering platform." Current recommended API is `create_agent` ("a minimal, highly configurable harness") plus **middleware** (guardrails, retries, routing, tool policies), built on LangGraph. Source: https://docs.langchain.com/oss/python/langchain/overview
```python
# pip install -qU langchain "langchain[openai]"
from langchain.agents import create_agent

def get_weather(city: str) -> str:
    """Get weather for a given city."""
    return f"It's always sunny in {city}!"

agent = create_agent(
    model="openai:gpt-6.1-sol",
    tools=[get_weather],
    system_prompt="You are a helpful assistant",
)
result = agent.invoke({"messages": [{"role": "user", "content": "What's the weather in San Francisco?"}]})
print(result["messages"][-1].content_blocks)
```
- Old vs new (https://docs.langchain.com/oss/python/migrate/langchain-v1): `create_react_agent` → `langchain.agents.create_agent`. Legacy chains (`LLMChain` …), retrievers, indexing API, hub, `langchain-community` re-exports moved to the **`langchain-classic`** package. The `langchain` namespace now covers agents, messages, tools, chat models, embeddings. Python ≥3.10 for 1.0; "The minimum rises to Python 3.11 in `langchain` 1.5". A tutorial using `LLMChain`, `initialize_agent`, `AgentExecutor`, `ConversationBufferMemory` or `from langchain.chains import …` is pre-1.0.
- **LangGraph** — `langgraph==1.3.6` (2026-12-22), https://github.com/langchain-ai/langgraph/releases . "Low-level orchestration framework and runtime for long-running, stateful agents"; benefits: durable execution, human-in-the-loop, memory, streaming; does not require LangChain. Source: https://docs.langchain.com/oss/python/langgraph/overview
```python
from langgraph.graph import StateGraph, MessagesState, START, END

def mock_llm(state: MessagesState):
    return {"messages": [{"role": "ai", "content": "hello world"}]}

graph = StateGraph(MessagesState)
graph.add_node(mock_llm)
graph.add_edge(START, "mock_llm")
graph.add_edge("mock_llm", END)
graph = graph.compile()
graph.invoke({"messages": [{"role": "user", "content": "hi!"}]})
```
- Layering stated in the docs: Deep Agents → built on LangChain agents → built on LangGraph.
- **LlamaIndex** — `v0.14.26` (2026-11-13) — still 0.x, no 1.0. https://github.com/run-llama/llama_index/releases . Repo tagline now "the document processing platform for AI"; docs call the company "the company behind LlamaParse" (hosted LlamaCloud renamed LlamaParse). Agents are workflow-based: `FunctionAgent` from `llama_index.core.agent.workflow`, run with `await agent.run(...)`, state via `Context(agent)`. Nav marks "(Deprecated) Query Engines + Pydantic Outputs" and keeps a "Migrating from ServiceContext to Settings" guide. Sources: https://developers.llamaindex.ai/python/framework/ , https://developers.llamaindex.ai/python/framework/getting_started/starter_example/
```python
from llama_index.core.agent.workflow import FunctionAgent
from llama_index.llms.openai import OpenAI

agent = FunctionAgent(
    tools=[multiply],
    llm=OpenAI(model="gpt-4o-mini"),
    system_prompt="You are a helpful assistant that can multiply two numbers.",
)
response = await agent.run("What is 1234 * 4567?")
```
- **LangSmith** — positioned as an observability platform ("full visibility into your LLM application"): tracing, dashboards/alerts, online + offline evaluation, datasets from traces, prompt engineering, deployment; cloud / hybrid / self-hosted; works with OpenAI, Anthropic, CrewAI, Vercel AI SDK, Pydantic AI. Source: https://docs.langchain.com/langsmith/home . The `langchain-ai/langsmith-sdk` repo "was archived on Oct 16, 2026. Python SDK moved to langchain-ai/langsmith-python and JS SDK to langchain-ai/langsmith-javascript" (last tag there v0.14.9, 2026-10-15). Source: https://github.com/langchain-ai/langsmith-sdk

---

## 5. Inference

### 5.1 vLLM — latest **v0.35.0** (2026-12-08), https://github.com/vllm-project/vllm/releases (0.34.0 on 2026-11-16; roughly one minor every 3 weeks)
- **Disaggregated prefill/decode** guide: https://docs.vllm.ai/en/latest/features/disagg_prefill/ (page dated December 23, 2026). Still labelled "experimental and subject to change". Why: separate prefill and decode instances let you tune TTFT and ITL independently and control tail ITL (prefill no longer interrupts decode). Stated caveat: "Disaggregated prefill DOES NOT improve throughput." A KV connector ships the prefill KV cache to the decode instance; connectors named: `ExampleConnector` (disk, testing only), `LMCacheConnectorV1`, `LMCacheMPConnector`, `NixlConnector`, `MooncakeConnector`, `MoRIIOConnector` (ROCm), `MultiConnector`, `OffloadingConnector`, `FlexKVConnectorV1`. Flag shape: `--kv-transfer-config '{"kv_connector":"FlexKVConnectorV1","kv_role":"kv_both"}'`. Security note: public gateways should strip `kv_transfer_params` from untrusted traffic. A sibling page covers a disaggregated **encoder**: https://docs.vllm.ai/en/latest/features/disagg_encoder/
- **KV offloading**: https://docs.vllm.ai/en/latest/features/kv_offloading_usage/ (dated December 24, 2026). `OffloadingConnector` "extends the prefix cache by offloading completed KV blocks to larger, slower tiers"; hits are promoted back to GPU. Specs: `CPUOffloadingSpec` (default, host RAM), `TieringOffloadingSpec` (CPU + filesystem / object store / P2P tiers), `FSOffloadingSpec` (GPU→file via GPUDirect Storage). Configured through `--kv-transfer-config` with `kv_connector_extra_config` (e.g. `cpu_bytes_to_use`). CUDA / ROCm / XPU only.
- **Speculative decoding**: https://docs.vllm.ai/en/latest/features/speculative_decoding/ (dated December 12, 2026). Methods: draft model, n-gram (`ngram`, `ngram_gpu`), suffix decoding, EAGLE / EAGLE-3, Multi-Token Prediction (`mtp`), DFlash (`dflash`), `dspark`, plus newer ones (LiLiCorr, DSpine, DFly, hierarchical LM head — experimental). Rejection-sampling verification is "theoretically lossless … up to the precision limits of hardware numerics"; FLy verification is lossy.
```
vllm serve <target-model> \
  --speculative-config '{"method": "draft_model", "model": "<draft-model>", "num_speculative_tokens": 5}'
```
  New in 2026: model vendors publish draft heads alongside weights — e.g. `deepseek-ai/eagle3_qwen3_8b_ttt7` and `deepseek-ai/dflash_qwen3_8b_block7` (created 2026-06-28) — and frontier open models ship an MTP layer usable as an internal drafter (Qwen4 `mtp_num_hidden_layers: 1`). Sources: https://huggingface.co/api/models?author=deepseek-ai , https://sebastianraschka.com/llm-architecture-gallery/mtp/
- **Quantization in vLLM**: https://docs.vllm.ai/en/latest/features/quantization/formats/ — methods `awq`, `gptq`, `fp8`, `modelopt` (FP8/FP4/MXFP8/INT8), `compressed-tensors` (LLM Compressor), `quark`, `torchao`, `inc`, `mxfp4`, `moe_wna16`, `experts_int8`, `w4afp8`; schemes include `nvfp4_per_token`, `mxfp4`, `mxfp8`, `int4_per_group_32`. GGUF in vLLM: "highly experimental and under-optimized" (https://docs.vllm.ai/en/latest/features/quantization/gguf/).

### 5.2 Quantization formats seen in the wild (from the model repos read for §2)
- **GGUF** (llama.cpp / Ollama / LM Studio) — e.g. `google/gemma-4-12B-it-qat-q4_0-gguf`, `meta-models/Muse-Glimmer-1.5-30B-GGUF`.
- **FP8** for GPU serving (`Qwen/Qwen4-35B-A3B-FP8`, `zai-org/GLM-5.4-FP8`), and **4-bit float**: NVFP4 (`mistralai/Mistral-Large-4-1T-A52B-NVFP4`), MXFP4 weights via QAT (Kimi K3.1 Pro), FP4 experts (DeepSeek V4.x `expert_dtype: fp4`).
- **QAT** releases from the vendor (Gemma 4 `-qat-q4_0`, `-qat-w4a16-ct` = compressed-tensors W4A16), INT4, MLX and ExecuTorch builds for on-device.

### 5.3 Local runtimes
- **llama.cpp** — reached **v1.0.0** (announcement dated November 13, 2026: semantic versioning with major bumps for breaking C API/ABI changes; "more than 150 architecture variants"; dynamic-library backends) https://huggingface.co/blog/ggml-org/llama-cpp-v1 . GitHub releases are still rolling build tags (latest `b13707`, 2026-12-24). README commands are now `llama cli -hf <repo>` and `llama serve -hf <repo>` ("Launch OpenAI-compatible API server"); binaries `llama-server`/`llama-cli` still referenced. Source: https://github.com/ggml-org/llama.cpp
- **Ollama** — **v0.40.26** (2026-12-24). Repo tagline: "Get up and running with Inkling, Kimi, GLM, MiniMax, DeepSeek, gpt-oss, Qwen, Gemma and other models." https://github.com/ollama/ollama/releases
- **MLX** — `mlx` **v0.33.0** (2026-12-18), `mlx-lm` **v0.32.2** (2026-10-16); `pip install mlx-lm`, `mlx_lm.generate`, built-in quantize + convert. https://github.com/ml-explore/mlx/releases , https://github.com/ml-explore/mlx-lm/releases

### 5.4 In-browser (WebGPU)
- **WebLLM** (`@mlc-ai/web-llm`) **v0.2.89** (2026-11-17): "Everything runs inside the browser with no server support and is accelerated with WebGPU"; OpenAI-compatible API, JSON-mode structured generation, Web Worker / Service Worker support. https://github.com/mlc-ai/web-llm
- **Transformers.js** (`@huggingface/transformers`) **4.3.2** (2026-10-28): runs ONNX models via ONNX Runtime; default in browser is CPU/WASM, opt in with `device: 'webgpu'`; README still says "The WebGPU API is still experimental in many browsers"; quantization picked with `dtype`. https://github.com/huggingface/transformers.js

---

## 6. Modern architectures 2026

### 6.1 Sebastian Raschka's LLM Architecture Gallery — https://sebastianraschka.com/llm-architecture-gallery/ (index https://sebastianraschka.com/llm-architecture-gallery/llms.txt, "Last updated: 2026-12-23")
- Covers **149 model architecture fact sheets, 29 concept explainers**, a side-by-side compare tool, a memory/KV-cache calculator, an attention-mechanism distribution table, an open-weight-gap table and a changelog/RSS.
- Concept explainers: Attention Residuals, Compressed convolutional attention, Cross-Layer KV Sharing, CSA and HCA (DeepSeek V4), DeepSeek Sparse Attention, Gated Attention, Gated Residuals, GQA, **Hybrid Attention**, IndexShare, KV cache per token, **Latent MoE**, Layer-wise attention budgeting, **Looped Transformer**, Manifold-constrained hyper-connections, MoE, MHA, **MLA**, **MTP**, NoPE, Per-Layer Embeddings, PolyNorm, QK-Norm, Qwen Sparse Attention, ShortConv, Sliding Window Attention.
- Models span GPT-2 XL → Dec 2026: Llama 3/3.2/4, Qwen3 → Qwen3.5/3.6/3.8 → Qwen4, DeepSeek V3/R1/V3.2/V4/V4.1, Kimi K2 → Kimi Linear → K2.5/2.6/2.7 → K3 → K3.1 Pro, GLM-4.5 → 5.4, MiniMax M2 → M4, Gemma 3 / Gemma 4, GPT-OSS, Mistral Small 3.1/4, Large 3/4, Mistral 5 previews, Nemotron 3 / 3.5, Meta Muse Spark Open / Muse Glimmer, Thinking Machines Inkling / Inkling 2, Liquid LFM2.5 / LFM3, xLSTM 7B, Ouro-Thinking, Sarvam 30B/105B, OLMo 2/3, Grok 2.5, and others.

### 6.2 MLA (Multi-Head Latent Attention)
- Primary source: DeepSeek-V2 paper, arXiv 2405.04434 (2024-05-07) https://arxiv.org/abs/2405.04434 . Caches a compressed latent instead of full K/V ("MLA shrinks the cache by compressing what" is stored, vs GQA grouping heads) — https://sebastianraschka.com/llm-architecture-gallery/mla/
- Shipped in: DeepSeek V3 (61 MLA layers), Kimi Linear / Kimi K3 (MLA on the full-attention layers), DeepSeek V4 ("MLA-style CSA/HCA"), GLM-5.4 (MLA + DeepSeek Sparse Attention), Mistral Large 4 (`kv_lora_rank`). Sources: gallery index lines + configs cited in §2.

### 6.3 Gated DeltaNet / Kimi Delta Attention (linear-attention hybrids)
- Gated DeltaNet: "Gated Delta Networks: Improving Mamba2 with Delta Rule", Yang, Kautz, Hatamizadeh, arXiv 2412.06464 (2024-12-09) https://arxiv.org/abs/2412.06464
- Kimi Delta Attention: "Kimi Linear: An Expressive, Efficient Attention Architecture", arXiv 2510.26692 (2025-10-30) https://arxiv.org/abs/2510.26692
- Gated Attention (the softmax layers kept in the hybrid): arXiv 2505.06708 (2025-05-10) https://arxiv.org/abs/2505.06708
- Shipped models (https://sebastianraschka.com/llm-architecture-gallery/hybrid-attention/ + configs in §2): **Qwen3-Next 80B-A3B** (2025-09-09; 36 DeltaNet + 12 gated attention), **Qwen3.5 397B** (2026-02-16; 45 + 15), Qwen3.6, Qwen3.8, **Qwen4-35B-A3B** — all 3:1 Gated DeltaNet : full attention. **Kimi Linear 48B-A3B** (20 KDA + 7 MLA), **Kimi K3** and **Kimi K3.1 Pro** (69 KDA + 24 Gated DSA). Mistral 5 Nano Preview uses "Gated DeltaProduct" (32 blocks) + sparse MQA.
- Mechanism (gallery wording): a Gated DeltaNet block "writes to a small fast-weight memory using a delta-rule update … One gate controls memory decay, and the other controls how strongly the new value updates that state." Benefit: far fewer layers contribute a growing KV cache.

### 6.4 Mamba-2 hybrids
- Mamba-2: "Transformers are SSMs: Generalized Models and Efficient Algorithms Through Structured State Space Duality", Dao & Gu, arXiv 2405.21060 (2024-05-31) https://arxiv.org/abs/2405.21060
- Shipped: NVIDIA **Nemotron 3 Super 120B-A12B** (2026-03-11): "Mostly Mamba-2 with a few GQA layers using NoPE; 8 GQA + 40 Mamba-2 + 40 MoE"; also Nemotron 3 Nano 30B-A3B. Source: gallery fact sheets (URL pattern https://sebastianraschka.com/llm-architecture-gallery/models/nemotron-3-super-120b-a12b/).

### 6.5 Looped transformers
- Lineage: Universal Transformers, arXiv 1807.03819 (2018-07-10); "Scaling up Test-Time Compute with Latent Reasoning: A Recurrent Depth Approach", arXiv 2502.05171 (2025-02-07); Mixture-of-Recursions, arXiv 2507.10524 (2025-07-14); **Ouro** — "Scaling Latent Reasoning via Looped Language Models", arXiv 2510.25741 (2025-10-29).
- Shipped: Ouro-Thinking 2.6B (ByteDance; 48 shared layers × 4 passes), Nanbeige 4.2 (22-layer stack run twice), Dory1.0, and at frontier scale **GLM-5.4** ("26 layers run once, 28 run twice, and 24 run once"; config `loop_cycles: 2`). Sources: https://sebastianraschka.com/llm-architecture-gallery/looped-depth-sharing/ , https://sebastianraschka.com/llm-architecture-gallery/models/glm-5-4/

### 6.6 Sparse ("indexer") attention — the other 2026 trend
- DeepSeek Sparse Attention (a learned indexer picks which earlier tokens to keep); earliest gallery entry using it is DeepSeek V3.2 (2025-12-01, "MLA with DeepSeek Sparse Attention"); V4 uses CSA/HCA; reused by GLM-5.2+ (with IndexShare), Mistral Large 4 ("MLA with modified DeepSeek Sparse Attention"), Kimi K3.1 Pro (Gated DSA), Qwen4 (Qwen Sparse Attention, 4-token micro-blocks; "30 Gated DeltaNet + 10 QSA"), MiniMax M3/M4 (MiniMax Sparse Attention). Note on dates: gallery dates are release dates; the Hugging Face `createdAt` dates in §2 are repo-creation dates and can be weeks earlier (e.g. Kimi K3: repo 2026-06-13, release 2026-07-27). Sources: https://sebastianraschka.com/llm-architecture-gallery/deepseek-sparse-attention/ , https://sebastianraschka.com/llm-architecture-gallery/qwen-sparse-attention/

---

## 7. Post-training 2026

### 7.1 "How frontier models train on outcomes in 2026" — Sergio Paniego (Hugging Face), **August 10, 2026**, https://huggingface.co/blog/sergiopaniego/agentic-rl-2026 (opened and summarised)
- Framing: companion to Class 3 of Hugging Face's agent-training series; surveys *public* lab reports (does not cover Anthropic or Cohere; excludes Gemma 4).
- **Lineage**: RLHF (learned preference reward + PPO, InstructGPT https://huggingface.co/papers/2203.02155) → DPO (https://huggingface.co/papers/2305.18290) → o1 → **RLVR**, a term from Tulu 3 ("Reinforcement Learning with Verifiable Rewards", https://huggingface.co/papers/2411.15124): the reward is a check you can run, not a learned preference model → DeepSeek-R1 showed it in the open with GRPO (https://huggingface.co/papers/2501.12948).
- **Rewards you can execute**: Qwen3, MiMo-7B, Magistral, Gemma 3 use verifiable rewards (math answers, code tests). Kimi K2 uses a self-critic anchored to signals from verifiable-reward training (https://huggingface.co/papers/2507.20534). GLM-5 mixes rule-based functions, outcome reward models and generative reward models (https://huggingface.co/papers/2602.15763).
- **"GRPO became a family"**:
  - GRPO — DeepSeekMath, arXiv 2402.03300 (2024-02-05): group-relative baseline, no value network.
  - DAPO — ByteDance, arXiv 2503.14476 (2025-03-18): Clip-Higher, dynamic sampling, token-level loss, overlong reward shaping.
  - Dr. GRPO — "Understanding R1-Zero-Like Training", arXiv 2503.20783 (2025-03-26): removes the objective bias that inflates response length.
  - GSPO — Qwen, "Group Sequence Policy Optimization", arXiv 2507.18071 (2025-07-24): importance ratio and clipping at sequence level.
  - CISPO — MiniMax-M1 paper, arXiv 2506.13585 (2025-06-16): clips importance-sampling weights instead of token updates.
  - Magistral (Mistral, https://huggingface.co/papers/2506.10910): drops zero-advantage groups.
- **TRL default**: `GRPOTrainer` "now defaults to `loss_type="dapo"` as of August 2026"; original `"grpo"` "not recommended due to length bias". Confirmed in TRL v1.20.0 docs (signature `loss_type='dapo'`; options grpo / dapo / dr_grpo / sapo) — https://huggingface.co/docs/trl/grpo_trainer . TRL v1.20.0 released 2026-12-09 (https://github.com/huggingface/trl/releases). The trainer also takes `tools`, `environment_factory` (experimental), `rollout_func`, OpenEnv integration, `use_vllm=True`; reward function signature `def reward_func(completions, **kwargs) -> list[float]`.
- **"The reward is becoming an environment"**: models act through tools and get reward after multi-step rollouts. Liquid AI's LFM2.5-2.6B runs each rollout in a sandbox and combines **a judge rubric + programmatic checks + a safety gate** (https://www.liquid.ai/blog/lfm2-5-2-6b); Cursor's Composer is similar. Companion post: "One sandbox per rollout, or how labs run RL for agents in 2026" (Sep 11, 2026) https://huggingface.co/blog/sergiopaniego/rl-environments-2026 (not opened beyond title/date).
- **RL then distillation**: DeepSeek-V4 trains per-domain experts with GRPO then merges them by on-policy distillation (https://huggingface.co/papers/2606.19348); MiMo-V2-Flash (https://huggingface.co/papers/2601.02780).

### 7.2 On-policy distillation
- Primary explainer: "On-Policy Distillation", Kevin Lu & Thinking Machines Lab, **October 27, 2025**, https://thinkingmachines.ai/blog/on-policy-distillation/ — student samples its own outputs, teacher grades every token; loss = per-token reverse KL; dense signal vs RL's one reward per episode. Reported: ~70% AIME'24 in ~150 steps; replicates Qwen3's reasoning result at ~1,800 GPU-hours vs 17,920 for RL. Use cases: personalisation and recovering lost behaviour (instruction-following fell 85% → 45% after mid-training on internal docs, restored to 83% by distilling from the earlier checkpoint) — pitched as a route to continual learning.
- "Distillation in 2026 (so far)" — S. Paniego, **July 8, 2026**, https://huggingface.co/blog/sergiopaniego/distillation-2026 : three jobs — compress big→small (Gemma 3/4, Qwen3, DeepSeek-R1-Distill), merge RL experts (DeepSeek-V4, MiMo-V2-Flash MOPD, Nemotron 3 Ultra), self-/cross-stage distillation (GLM-5 uses an earlier checkpoint as teacher; Cursor Composer 2.5 https://cursor.com/blog/composer-2-5).
- **MOPD** (Multi-Teacher On-Policy Distillation) — S. Paniego, **November 3, 2026**, https://huggingface.co/blog/sergiopaniego/mopd-trl : per-domain RL experts from a shared SFT checkpoint; student samples, each prompt is routed to its domain expert, reverse KL on the student's tokens. Listed users: Mistral Large 4, Kimi K3, DeepSeek-V4, GLM-5, Nemotron 3 Ultra, MiMo-V2.6, LFM2.5. TRL: `AsyncDistillationTrainer` in `trl.experimental.async_distillation`.

### 7.3 Muon optimizer — status
- Origin: Keller Jordan, "Muon: An optimizer for hidden layers in neural networks", **December 8, 2024**, https://kellerjordan.github.io/posts/muon/ — "MomentUm Orthogonalized by Newton-Schulz"; applies only to 2D hidden-layer weights; embeddings, biases, heads stay on AdamW.
- Scale evidence: "Muon is Scalable for LLM Training" (Moonshot: Liu, Su, Yao et al.), arXiv 2502.16982 (2025-02-24) https://arxiv.org/abs/2502.16982
- **Now in PyTorch core**: `torch.optim.Muon(params, lr=0.001, weight_decay=0.1, momentum=0.95, nesterov=True, ns_coefficients=(3.4445, -4.775, 2.0315), eps=1e-07, ns_steps=5, adjust_lr_fn=None)`, documented for PyTorch 2.16.0; "Only 2D parameters of hidden layers". https://docs.pytorch.org/docs/2.16/generated/torch.optim.Muon.html
- Still an active research area: e.g. "Delving into Muon and Beyond" arXiv 2602.04669 (2026-02-04), "The Newton-Muon Optimizer" arXiv 2604.01472 (2026-04-01), "Muon-LoGo" arXiv 2611.39929 (2026-11-29) (titles/dates from the arXiv API; papers not read).

---

## 8. Evals

### 8.1 "Evals for AI Engineers: Systematically Measuring and Improving AI Applications" — Shreya Shankar & Hamel Husain, O'Reilly
- Publication date **23 October 2026**, ISBN 9798341660724, 225 pages. Source: https://books.google.co.in/books/about/Evals_for_AI_Engineers.html?id=J0Tx0QEACAAJ . Description: find and prioritise failures via systematic error analysis; build trustworthy evals with code checks, LLM judges, human feedback, synthetic data; monitor regressions and optimise quality/latency/cost.
- Chapter list as shown on a public book-club page (https://luma.com/5vibugt3, undated; O'Reilly's own ToC page returned 403 — see "Could not open"): 1 Introduction · 2 LLMs and Evaluation Basics · 3 Error Analysis · 4 Collaborative Evaluation Practices · 5 Implementing Automated Evaluators · 6 Evaluating Multi-Turn Conversations · 7 Evaluating Retrieval-Augmented Generation · 8 Evaluating Tool Use and Complex Agents · 9 Continuous Integration and Deployment for LLM Agents · 10 Interfaces for Human Review · 11 Data Analysis for Traces · 12 Improving LLM Agents.
- Search-result snippets of the O'Reilly ToC (not opened) add: Ch 3 covers open coding → axial coding of failure modes; Ch 4 covers inter-annotator agreement (percent agreement, Cohen's kappa); Ch 5 covers LLM-as-judge prompts, data splits for validating judges, and estimating true success rates with imperfect judges (bootstrap). Treat as unverified.

### 8.2 Benchmark status
- **SWE-bench Verified — effectively retired as a frontier signal.** OpenAI, "Why we no longer evaluate SWE-bench Verified", **February 23, 2026** https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/ : SOTA moved only 74.9% → 80.9% in six months; in an audit of 138 problems o3 often failed, **59.4% had material test/description issues**; every frontier model tested could reproduce the original fix or problem text (contamination). They recommended SWE-bench Pro.
- **SWE-Bench Pro — recommendation retracted.** OpenAI, "Separating signal from noise in coding evaluations", **July 8, 2026** https://openai.com/index/separating-signal-from-noise-coding-evaluations/ : audit found ~30% of tasks broken (pipeline flagged 27.4%, human annotators 34.1%); "we retract our earlier recommendation to adopt SWE-Bench Pro." No replacement named.
- swebench.com still hosts Verified (500 human-validated instances), Multimodal, Multilingual, Lite, Full and a "Bash Only" (mini-SWE-agent) view; scores did not render for the fetcher. https://www.swebench.com/
- **METR time horizons** — https://metr.org/time-horizons/ : page last updated September 8, 2026 and marked "**no longer actively updated**". Current suite "Time Horizon 1.1"; "Measurements above 16 hrs are unreliable with our current task suite." Data file https://metr.org/assets/benchmark_results_1_1.yaml — latest entries (50% horizon / 80% horizon): GPT-5.2 (rel. 2025-12-11) 5.9 h / 66 min; Claude Opus 4.6 (2026-02-05) 12.0 h / 70 min; GPT-5.3-Codex 5.8 h / 55 min; Gemini 3.1 Pro (2026-02-19) 6.4 h / 90 min; GPT-5.4 (2026-03-05) 5.7 h / 54 min; **Claude Mythos Preview (early) (2026-04-07) 17.4 h / 186 min** — above the 16 h reliability ceiling. Doubling time in the file: 128.7 days from 2023 on (CI 104–158), 187.8 days all-time stitched (excludes points with p50 > 16 h). I.e. the suite saturated in spring 2026; no model released after April 2026 is on the page.
- METR's recent output has shifted to assessments and tooling: "Five Basic Questions About Reward Hacking on METR Tasks" (Dec 19, 2026), "Open-Source Agent Evaluation Platform" (Hawk, Dec 17, 2026), "Measuring AI Abilities to Conceal and Detect Off Task Actions" (Dec 15, 2026). https://metr.org/
- Gallery side-note: Raschka's gallery now tracks "Artificial Analysis Intelligence Index v5.1" (v4.3.2 and v5.0.2 archived) — indices are being re-versioned as they saturate. https://sebastianraschka.com/llm-architecture-gallery/aa-intelligence-index/

---

## 9. Security and regulation

### 9.1 OWASP Top 10 for Agentic Applications (2026 edition) — published **December 9, 2025**
Sources: https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/ and the announcement https://genai.owasp.org/2025/12/09/owasp-top-10-for-agentic-applications-the-benchmark-for-agentic-security-in-the-age-of-autonomous-ai/
- ASI01 Agent Goal Hijack
- ASI02 Tool Misuse
- ASI03 Identity & Privilege Abuse
- ASI04 Agentic Supply Chain Vulnerabilities
- ASI05 Unexpected Code Execution
- ASI06 Memory & Context Poisoning
- ASI07 Insecure Inter-Agent Communication
- ASI08 Cascading Failures
- ASI09 Human-Agent Trust Exploitation
- ASI10 Rogue Agents

### 9.2 OWASP Top 10 for LLM Applications
- **2025 edition** (https://genai.owasp.org/llm-top-10/): LLM01 Prompt Injection · LLM02 Sensitive Information Disclosure · LLM03 Supply Chain · LLM04 Data and Model Poisoning · LLM05 Improper Output Handling · LLM06 Excessive Agency · LLM07 System Prompt Leakage · LLM08 Vector and Embedding Weaknesses · LLM09 Misinformation · LLM10 Unbounded Consumption.
- A **2026 list is now on the site** (https://genai.owasp.org/top-10-for-llm-applications-2026/, undated; its "Download Guide" buttons still point at the 2025 PDF, so treat as newly posted / status unconfirmed): LLM01:2026 Prompt Injection · LLM02 Sensitive Information Disclosure · LLM03 Excessive Agency · LLM04 Supply Chain · LLM05 Data and Model Poisoning · LLM06 Unbounded Consumption · LLM07 Misinformation · LLM08 **Hidden Context Exposure** · LLM09 Vector and Embedding Weaknesses · LLM10 Improper Output Handling. Visible differences vs 2025: Excessive Agency rises 6 → 3; "System Prompt Leakage" is replaced by "Hidden Context Exposure"; Improper Output Handling drops 5 → 10.

### 9.3 EU AI Act — status Dec 2026
Sources: European Commission page (last updated 27 November 2026) https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai ; timeline (last updated 31 August 2026) https://artificialintelligenceact.eu/implementation-timeline/
- In force 1 Aug 2024. Prohibitions + AI literacy apply since 2 Feb 2025. GPAI model obligations + governance apply since 2 Aug 2025 (GPAI Code of Practice published July 2025, voluntary). 
- **2 Aug 2026**: "the remainder of the Act starts to apply" — AI Office and national authorities enforce; transparency duties (chatbot disclosure, AI-generated content, deepfakes) take effect.
- **The AI Omnibus is law**: proposed 19 Nov 2025, political agreement 7 May 2026, "entered into force on 27 July 2026". It **delays high-risk obligations**: Annex III high-risk systems (biometrics, education, employment…) from **2 December 2027**; Annex I (AI in regulated products) from **2 August 2028**.
- New prohibition (nudification / non-consensual intimate imagery and CSAM) applies from **2 December 2026**.
- GPAI models placed on the market before 2 Aug 2025 must comply by 2 Aug 2027.

### 9.4 India
- **India AI Governance Guidelines** — released by MeitY under the IndiaAI Mission on **5 November 2025**; principle-based ("a combination of institutional design, voluntary governance measures and techno-legal instruments"); status "Guidance / Advisory", i.e. **not binding law**. Source: AZB & Partners "India AI Regulatory Tracker, 2nd Ed." (September 2026) https://www.azbpartners.com/wp-content/uploads/2026/09/India-AI-Regulatory-Tracker-2nd-Ed-Correct-Final.pdf (the MeitY/digitalindia.gov.in press release returned 403).
- **Binding AI-content rules exist**: IT (Intermediary Guidelines and Digital Media Ethics Code) Amendment Rules — draft 10 Feb 2026, **in force 20 February 2026**: defines "synthetically generated information" (SGI); platforms must label SGI via metadata/identifiers; significant social media intermediaries must get user declarations and verify them; takedown within **3 hours** on government/court direction and **2 hours** for certain sensitive content incl. deepfakes and non-consensual intimate imagery; non-compliance risks safe harbour. A Draft Second Amendment (30 Mar / 21 Apr 2026; comments to 7 May 2026) would require a continuous visible label for the whole duration of the content — still draft per the Sept 2026 tracker. Same AZB source.
- Sector: RBI FREE-AI report (13 Aug 2025, guidance); SEBI AI advisory (5 May 2026) and RE-responsibility amendments (Feb 2025, in force). Same AZB source.
- **DPDP Rules 2025** — notified 13/14 November 2025 (G.S.R. 777(E)); three phases: (1) **14 Nov 2025** definitions + Data Protection Board establishment; (2) **November 2026** consent-manager registration and related Board powers; (3) **May 2027 (18 months)** all substantive duties — notices, consent, data-principal rights, children's data, breach intimation, security safeguards, cross-border transfer. Source: Chambers / S&R Associates article dated 24 Nov 2025 https://chambers.com/articles/s-r-data-india-s-digital-personal-data-protection-regime-takes-effect . A 22 Nov 2026 trade article says consent-manager registration is "among the first requirements to become operative" but does not confirm the commencement (https://egov.eletsonline.com/2026/11/india-s-dpdp-rules-set-registration-regime-for-consent-managers/). **I could not open an official MeitY/Gazette page confirming Phase 2 actually commenced in Nov 2026 — say "scheduled".** So as of Dec 2026 the core DPDP duties are *not yet* enforceable; the date to teach is May 2027.

### 9.5 United States
- **Federal**: no federal AI statute and no enacted preemption. Executive Order 14365, "Ensuring a National Policy Framework for Artificial Intelligence", **December 11, 2025** — creates a DOJ AI Litigation Task Force to challenge state AI laws, tells Commerce to list "onerous" state laws, conditions some BEAD funds, asks FCC/FTC to act, and calls for preemptive federal legislation (carve-outs: child safety, data-centre infrastructure, state procurement). https://www.whitehouse.gov/presidential-actions/2025/12/eliminating-state-law-obstruction-of-national-artificial-intelligence-policy/
- FTC issued a **Proposed** Policy Statement on 1 July 2026 (comment period to 31 July) arguing state laws like Colorado's may be preempted by FTC Act §5; DOJ intervened (24 Apr 2026) in xAI's suit against Colorado's original Act, whose enforcement was stayed. Source: Arnold & Porter advisory, 23 July 2026 https://www.arnoldporter.com/en/perspectives/advisories/2026/07/colorado-narrows-its-ai-law-but-the-ftc-says-thats-not-enough
- **Colorado**: the 2024 Colorado AI Act (SB 24-205) was **repealed and replaced**; signed 14 May 2026; **effective 1 January 2027**; narrower — automated decision-making technology that materially influences consequential decisions (employment, lending, insurance, healthcare); notice, adverse-outcome explanation within 30 days, correction and human review rights; AG enforcement, no private right of action. Source: Greenberg Traurig alert, 28 May 2026 https://www.gtlaw.com/en/insights/2026/5/colorado-repeals-and-replaces-the-colorado-ai-act
- **California**: AI Transparency Act (SB 942 / AB 853) effective date moved to **2 August 2026**; large-platform duties from 1 Jan 2027; capture-device duties from 1 Jan 2028. California's Transparency in Frontier AI Act (frontier-model developer framework) is in place and New York aligned to it. **New York RAISE Act**: signed Dec 2025, amended 27 Mar 2026 into a transparency/reporting law (72-hour incident reporting; penalties up to $1M first / $3M subsequent). **Utah** SB 149 in effect since 1 May 2024, narrowed in 2025. Source: Cooley, 24 April 2026 https://www.cooley.com/news/insight/2026/2026-04-24-state-ai-laws-where-are-they-now
- Not verified from an opened page: Texas TRAIGA status, exact SB 53 effective date, and any Congressional action after July 2026 (a search snippet reports Democrats in late Nov 2026 resisting preemption — unopened).

---

## 10. RAG / search 2026

### 10.1 Contextual Retrieval (Anthropic) — **September 19, 2024**, https://www.anthropic.com/news/contextual-retrieval
- Prepend a short, document-aware context to every chunk before embedding **and** before building the BM25 index ("Contextual Embeddings" + "Contextual BM25"). Core instruction: "Please give a short succinct context to situate this chunk within the overall document"… "Answer only with the succinct context and nothing else."
- Top-20 retrieval failure rate (baseline 5.7%): contextual embeddings −35% (3.7%); + contextual BM25 −49% (2.9%); + reranking −67% (1.9%). One-time cost ≈ $1.02 per million document tokens with prompt caching.
- "If your knowledge base is under 200,000 tokens (about 500 pages), you can include the entire knowledge base in the prompt" — written in 2024; with 1M-token context standard on current models (§2) that threshold is now ~5× higher in principle, though cost/latency still argue for retrieval. (The second half is my inference, not on the page.)

### 10.2 Agentic search vs RAG — primary source from Anthropic
- "Effective context engineering for AI agents", Anthropic Engineering, **September 29, 2025**, https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents : Claude Code uses a hybrid model — "CLAUDE.md files are naively dropped into context up front," while "primitives like glob and grep allow it to navigate its environment and retrieve files just-in-time," "effectively bypassing the issues of stale indexing and complex syntax trees." Same post defines compaction, structured note-taking (memory outside the context window) and sub-agent architectures ("Specialized sub-agents can handle focused tasks with clean context windows").
- Current Claude Code docs are consistent: no embedding index is described; search is the built-in Grep and Glob tools, optionally augmented by **code-intelligence (LSP) plugins** "so it can jump to definitions, find references, and surface type errors directly instead of scanning the tree" — https://code.claude.com/docs/en/large-codebases . Subagents (Explore) keep search output out of the main context — https://code.claude.com/docs/en/sub-agents
- OpenAI's Codex loop post (§3.3) likewise lists shell + plan tools, not a vector index.

### 10.3 Vector / search engines (versions read 2026-12-25)
- **pgvector 1.0.0** — released **2026-12-08** (first 1.0). "Enabled iterative index scans by default for HNSW", default IVFFlat probes = `sqrt(lists)`, asynchronous I/O for indexes, vacuum progress, `sparsevec` improvements. Previous line 0.8.7. Source: https://github.com/pgvector/pgvector/blob/master/CHANGELOG.md
- **Qdrant v1.21.0** — 2026-12-21. "Enable PiPNN by default, build HNSW indices several times faster"; approximate sparse search (`max_sparse_dims`); per-prefetch scores and weighted DBSF fusion for hybrid queries; strict mode `require_tenant_filter`. Source: https://github.com/qdrant/qdrant/releases/tag/v1.21.0
- **Chroma 1.5.9** — 2026-05-05 (latest on PyPI and GitHub; no newer server release since May). "Chroma Cloud powers serverless vector, hybrid, and full-text search". Repo tagline "Search infrastructure for AI". Sources: https://pypi.org/project/chromadb/ , https://github.com/chroma-core/chroma
- **turbopuffer** — "fast, object-storage native search engine" (object storage as source of truth, NVMe + memory cache); vector (dense + sparse), BM25 full-text, filters, **regex search with trigram indexes**; copy-on-write namespace branching. Docs figures: 768-dim vector query on 10M docs warm p50 14 ms / cold p50 874 ms; claimed scale 1T+ documents. Python client `turbopuffer` 3.5.1 (2026-12-21). Sources: https://turbopuffer.com/docs , https://pypi.org/project/turbopuffer/
- Direction of travel: every engine now sells **hybrid** (dense + sparse/BM25 + filters, even regex) rather than pure vector similarity.

### 10.4 Tree-based / vectorless retrieval — PageIndex
- `VectifyAI/PageIndex` v0.8.13 (2026-12-15), ~41k stars. "Vectorless, Reasoning-based RAG … No Vector DB, No Chunking". Two steps: "**Index**: generate a tree-structure index for each document; **Retrieve**: agentically search that tree with LLM reasoning." Pitch: "similarity ≠ relevance". Nov 2026: "PageIndex Agent" (OCR-free multimodal, line-level citations). Source: https://github.com/VectifyAI/PageIndex

### 10.5 GraphRAG
- `microsoft/graphrag` v3.3.0 (2026-10-08). Paper: "From Local to Global: A Graph RAG Approach to Query-Focused Summarization", arXiv 2404.16130 (2024-04-24). README now opens with a WARNING: "GraphRAG is a research project… Since our first release in July 2024 the capabilities of frontier models have changed dramatically, and our portfolio of research projects has diversifie[d]…" — i.e. Microsoft itself positions it as research, not a product. Source: https://github.com/microsoft/graphrag

---

## 11. Frontier ideas

### 11.1 Diffusion language models — what actually shipped
- **Mercury / Mercury 2 (Inception Labs)** — paper "Mercury: Ultra-Fast Language Models Based on Diffusion", arXiv 2506.17298 (2025-06-17). Mercury 2: "the world's fastest reasoning language model", 1,009 tokens/s on NVIDIA Blackwell (vendor claim), $0.25 / $0.75 per 1M tokens in/out, 128K context, OpenAI-compatible API, tool calling + schema-constrained JSON; generation described as "parallel refinement" (several tokens at once, converging over a few steps). Source: https://www.inceptionlabs.ai/blog/introducing-mercury-2 (page shows November 18, 2026; press coverage and a Business Wire URL date the launch to 24 Feb 2026 — Business Wire returned 403, so the launch date is unconfirmed).
- **DiffusionGemma (Google, open weights)** — `google/diffusiongemma-26B-A4B-it`, repo created 2026-06-09, ~287k downloads; community MLX / NVFP4 / LoRA derivatives exist. Source: https://huggingface.co/api/models?search=diffusiongemma&author=google (model card not opened).
- Research line: LLaDA — "Large Language Diffusion Models", arXiv 2502.09992 (2025-02-14); "Improved Large Language Diffusion Models", arXiv 2606.25331 (2026-06-24).
- Gemini Diffusion status: not verified (no Gemini API model with "diffusion" in the name appeared in the model list read in §2.3).

### 11.2 Latent reasoning
- Coconut — "Training Large Language Models to Reason in a Continuous Latent Space", arXiv 2412.06769 (2024-12-09).
- Recurrent-depth — arXiv 2502.05171 (2025-02-07). Ouro — "Scaling Latent Reasoning via Looped Language Models", arXiv 2510.25741 (2025-10-29).
- Shipped form in 2026 is the **looped transformer** (§6.5): GLM-5.4 runs 28 middle layers twice; Ouro-Thinking 2.6B, Nanbeige 4.2, NVIDIA Dory.

### 11.3 Test-time training
- "The Surprising Effectiveness of Test-Time Training for Few-Shot Learning", Akyürek et al., arXiv 2411.07279 (2024-11-11). (No 2026 production deployment was found/opened; DeepSeek's speculative-decoding draft heads are named `…_ttt7`, meaning unverified.)

### 11.4 Continual learning
- "Nested Learning: The Illusion of Deep Learning Architectures", Behrouz et al., arXiv 2512.24695 (2025-12-31).
- Practical 2026 answer is *not* online weight updates but (a) file-based agent memory (Claude Code auto memory `MEMORY.md`, §3.1), and (b) on-policy distillation from an earlier checkpoint to recover lost behaviour (Thinking Machines, §7.2: "suggesting a route to continual learning").

### 11.5 Karpathy's repos
- **autoresearch** — https://github.com/karpathy/autoresearch — created 2026-03-06, last push 2026-03-26, ~103k stars. "AI agents running research on single-GPU nanochat training automatically." Three files: `prepare.py` (fixed), `train.py` ("the single file the agent edits… full GPT model, optimizer (Muon + AdamW), and training loop"), `program.md` (human-edited instructions — "essentially a super lightweight 'skill'"). Fixed **5-minute** wall-clock training budget; metric **val_bpb** (validation bits per byte). Loop: modify code → train 5 min → keep or discard → repeat overnight.
- **nanochat** — https://github.com/karpathy/nanochat — created 2025-10-13, last push 2026-09-07 (last commits 2026-07-03), ~61.5k stars. "The best ChatGPT that $100 can buy." / "the simplest experimental harness for training LLMs… single GPU node… tokenization, pretraining, finetuning, evaluation, and inference". Maintains a **"Time-to-GPT-2" leaderboard** on 8×H100: original GPT-2 = 168 h (2019, ~$43,000); 3.04 h (Jan 29 2026) → 2.02 h (Mar 4 2026, ClimbMix dataset) → **1.80 h via autoresearch round 1 (Mar 9 2026)** → **1.65 h autoresearch round 2 (Mar 14 2026)**.
- **microgpt** — a gist, not a repo: https://gist.github.com/karpathy/8627fe009c40f57531cb18360106ce95 — created 2026-02-11, file `microgpt.py`, 199 lines. Docstring: "The most atomic way to train and run inference for a GPT in pure, dependency-free Python. This file is the complete algorithm. Everything else is just efficiency." Imports only `os`, `math`, `random`.
- Also: gist `llm-wiki.md` (created 2026-04-04) https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f (not opened).

---

## Version cross-check (PyPI JSON API, read 2026-12-25)
`mcp` 2.4.1 (2026-12-23) · `claude-agent-sdk` 0.2.205 (2026-12-24) · `openai-agents` 0.30.0 (2026-12-24) · `langchain` 1.7.1 (2026-12-21) · `langgraph` 1.3.6 (2026-12-22) · `llama-index` 0.14.26 (2026-11-13) · `vllm` 0.35.0 (2026-12-08) · `trl` 1.20.0 (2026-12-09) · `chromadb` 1.5.9 (2026-05-05) · `qdrant-client` 1.21.0 (2026-12-21) · `turbopuffer` 3.5.1 (2026-12-21) · `graphrag` 3.3.0 (2026-10-08) · `pageindex` 0.8.13 (2026-12-15). Source pattern: https://pypi.org/pypi/<package>/json

## Could not open (do not cite as verified)
- https://www.oreilly.com/library/view/evals-for-ai/9798341660717/ — HTTP 403 (official ToC for "Evals for AI Engineers"; chapter list above is from a book-club page).
- https://shroffpublishers.com/index.php?attachment_id=4226&dispatch=attachments.getfile — 403 (publisher ToC PDF).
- https://dev.meta.ai/llama/docs/model-cards-and-prompt-formats/ — DNS failure (llama.com/docs → developer.meta.com → dev.meta.ai). Meta's own model cards for Muse Spark Open / Muse Glimmer not opened.
- https://modelcontextprotocol.io/sdk.md — 404 (SDK list taken from GitHub instead).
- https://www.digitalindia.gov.in/press_release/meity-unveils-india-ai-governance-guidelines-… — 403 (India AI Governance Guidelines press release; used AZB tracker PDF).
- Official MeitY / Gazette page for DPDP Rules commencement — not found/opened; phase dates are from a law-firm article.
- https://ai-law-center.orrick.com/colorado/ — 403.
- https://www.businesswire.com/news/home/20260224034496/en — 403 (Mercury 2 launch release).
- https://www.swebench.com/ leaderboards — page loads but scores are rendered client-side; no current numbers captured.
- https://platform.kimi.ai/docs/pricing/chat — opened, but price cells were empty in the fetched content (Kimi API prices unknown).
- https://www.alibabacloud.com/help/en/model-studio/models — opened, but no prices/context windows for Qwen API models.
- Mistral API prices — not on the models overview page; pricing page not opened.
- `mistralai/NemoChonk-*-Preview` config.json — not readable (gated).
- Not attempted / not verified: Gemini Diffusion status; Texas TRAIGA; California SB 53 exact effective date; US Congressional action after July 2026; OpenAI Codex CLI docs on sandboxing/AGENTS.md beyond the README and the agent-loop post; LangSmith OpenTelemetry support; SGLang; Ollama/MLX feature details; ARC-AGI, Terminal-Bench, HLE and other benchmark leaderboards.

## Caveats on method
- Hugging Face `createdAt` = repo creation, not public release. Raschka's gallery dates are release dates.
- Several pages are undated living docs (Anthropic, OpenAI, Google model/pricing pages); they are cited as "live on 2026-12-25". Prices change — re-read before quoting in a lesson.
- Google's Gemini docs moved: ai.google.dev/gemini-api/docs/* → aistudio.google.com/docs/*. OpenAI Codex docs partly moved to learn.chatgpt.com/docs. Claude Agent SDK docs moved to code.claude.com/docs/en/agent-sdk/. Moonshot platform → platform.kimi.ai. LangSmith SDK repos renamed. Old links in lessons will redirect or break.
- Summaries of non-markdown pages were produced by the fetch tool's summariser; quoted strings were returned as quotes but long tables (pricing) should be re-verified against the live page before publishing exact numbers.
