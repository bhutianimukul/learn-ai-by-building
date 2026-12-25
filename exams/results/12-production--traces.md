# Exam result: 12-production/traces

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

Score: 12 right, 0 partly, 0 wrong. Pass (mark: 10 of 12, none wrong on 2, 6 and 8).

1. The rewrite: right
2. Build the tree: right
3. No root: right
4. The grown bar: right
5. All green: right
6. Two traces: right
7. Two model names: right
8. Review this exporter: right
9. The trap: right
10. Negative time: right
11. Sampling: right
12. Cumulative trace: right. "What crosses to the other service" could be read as asking for more than the tracing header.

## Changed

- Exam: question 12 now asks what tracing information crosses to the other service.
- Lesson: nothing.

## Outside claims checked at the source

- The GenAI conventions moved to their own repository, have the status Development, and v0.1.0 (21 November 2026) renamed the cache token attribute. `gen_ai.system` was replaced and `gen_ai.retrieval.client` is deprecated.
- Content is not captured by default, with the four values of the environment variable, and the advice to store it externally and record references.
- The error rules: exception message as status description, the condition on sensitive details, and handled errors not recorded on the operation.
- Span names, kinds and required attributes for model, search and tool calls, and the model span covering automatic retries.
- The sampling quotes and the W3C rule on personal data in `traceparent` and `tracestate`.

All held.
