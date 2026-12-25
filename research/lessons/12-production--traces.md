# Claims sheet: 12-production/traces

Written 2026-12-26. All pages opened that day and read as raw text or raw Markdown, not through a summary.

## Where the numbers come from

Every duration, token count and text comes from `code/_lib/spans.py`, a simulation with a simulated clock. No model ran. All printed numbers are asserted in `code/12-production/traces.py`. The JavaScript copy in `widgets/traces.js` gave identical spans, ids, answers and self times for 300 random settings.

## Claims

| Claim | Quote | Source |
|---|---|---|
| The conventions moved | "GenAI semantic conventions have moved to the OpenTelemetry GenAI semantic conventions repository" (fetch tool) | opentelemetry.io/docs/specs/semconv/gen-ai/ |
| Status Development | "**Status**: [Development]" on docs/README.md and on each `gen_ai` span page | github.com/open-telemetry/semantic-conventions-genai |
| First release of its own | v0.1.0, published 2026-11-21T00:29:01Z: "First standalone release of the GenAI semantic conventions" | releases/tag/v0.1.0 |
| cache_creation renamed | "Rename `gen_ai.usage.cache_creation.input_tokens` to `gen_ai.usage.cache_write.input_tokens`" | same |
| gen_ai.system replaced | "Deprecated, use `gen_ai.provider.name` instead." | semantic-conventions v1.37.0, registry/attributes/gen-ai.md |
| Search client span deprecated | "Retrieval performed by GenAI frameworks and applications SHOULD be reported with the `gen_ai.retrieval` span." | docs/gen-ai/registry/spans/gen_ai.retrieval.client.md |
| What Development means | "breaking changes and performance issues MAY occur"; "Long-term dependencies SHOULD NOT be taken against signals in Development." | opentelemetry.io/docs/specs/otel/versioning-and-stability/ |
| Model span: name, kind, retries | "`{gen_ai.operation.name} {gen_ai.request.model}`"; "SHOULD be `CLIENT`"; "including automatic retries" | registry/spans/gen_ai.client.inference.md |
| Tool span | "`{gen_ai.operation.name} {gen_ai.tool.name}`", INTERNAL | registry/spans/gen_ai.execute_tool.md |
| Search span | "`{gen_ai.operation.name}`", INTERNAL; only operation name is Required | registry/spans/gen_ai.retrieval.md |
| Content is sensitive, off by default | "considered sensitive and are often large in size"; "SHOULD NOT capture them by default" | docs/README.md |
| The switch and its values | `OTEL_INSTRUMENTATION_GENAI_CAPTURE_CONTENT`: NO_CONTENT (Default), SPAN_ONLY, EVENT_ONLY, SPAN_AND_EVENT | same |
| References instead of content | "Store content externally and record references on the spans."; "Using external storage enables separate access controls." | same |
| Double counting | 150, 50, 70, 50, 80; "Summing all spans double-counts them (400)." | same |
| input_tokens includes cached | "This value SHOULD include cached tokens and input tokens of all modalities." | gen_ai.client.inference.md, note 32 |
| Evaluation event | "SHOULD be parented to GenAI operation span being evaluated when possible" | registry/events/gen_ai.evaluation.result.md |
| Definition of a span; Unset | "A span represents a unit of work or operation."; "Unset represents a span that completed without an error." | opentelemetry.io/docs/concepts/signals/traces/ |
| Error text | "the span status description SHOULD be set to the exception message"; "which is not expected to contain sensitive details"; handled errors "SHOULD NOT be recorded" on the operation | semantic-conventions, docs/general/recording-errors.md (its own status: Development) |
| Sensitive data list | PII, credentials, session tokens, financial, health, user behaviour; "it can't determine what data is sensitive in your specific context on its own" | opentelemetry.io/docs/security/handling-sensitive-data/ |
| Sampling | "tens of small traces per second or lower"; "must be stateful systems" | opentelemetry.io/docs/concepts/sampling/ |
| traceparent | format, 16 and 8 bytes, zeros invalid; the example value; "MUST NOT use traceparent and tracestate fields for any personally identifiable or otherwise sensitive information" | w3.org/TR/trace-context/ |
| Python calls | `start_as_current_span`, `set_attribute`, `get_current_span` | opentelemetry.io/docs/languages/python/instrumentation/ |

## Could not confirm

- The OpenTelemetry Python snippet was not run here, and the page says so.
- "Many tracing tools read OTLP", batching on another thread: common knowledge, no page quoted.
- How completely any given library follows these conventions. The lesson tells the reader to check.
- No wild card: we did not look for a company story beyond the two pages above.

## Browser list

- `<trace-lab>` at 390 px: name and time on one line, bar under them. Long field names wrap. The five bars are buttons, reachable by Tab.
- "Record the texts" on: the text fields turn to the error colour, contrast in both themes.
- The lookup slider beyond 3,000 ms: the bar turns red, status still 200.
- The flow at both widths, first with the default, then with the failed tool. In step 5 the boxes should slide into the tree.
- `d4-sampling` runs 2,000 simulated requests: check the time in Pyodide.
- Tables in "In real models" on a phone.
