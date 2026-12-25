# Claims sheet: 10-agents/tool-design-inputs-and-errors

Written 2026-12-26. All pages opened that day. Doc pages were read as raw Markdown (address with `.md`), posts as the page's own text.

## Where the numbers come from

Everything is computed by `code/_lib/order_tools.py`. No model was run and no key was used. The 60 orders and the eight bad calls are ours. The copier is a stand-in with one rule, and the page calls it that. Tokens are characters divided by 4.

Refused of 8: loose 1, tight 7 · tokens: 6,521, 1,358, 254 · late orders: 22, delivered: 25 · copier: 0 and 3 of 7 · silent cut 219 tokens, honest page 251 · ten rows: indented JSON 275, JSON 219, CSV 91 · budgets 2000, 600, 150, 20: 50, 25, 5, 0 rows.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Poka-yoke; absolute paths | "Poka-yoke your tools. Change the arguments so that it is harder to make mistakes." "we changed the tool to always require absolute filepaths—and we found that the model used this method flawlessly" | https://www.anthropic.com/engineering/building-effective-agents (2024-12-19) |
| Instructive errors | "Instead of generic errors such as `"failed"`, include what went wrong and what Claude should try next (for example, `"Rate limit exceeded. Retry after 60 seconds."`)." "so limit how many retries your loop allows" | https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls |
| Paging, truncation, 25,000 tokens | "some combination of pagination, range selection, filtering, and/or truncation with sensible default parameter values"; "For Claude Code, we restrict tool responses to 25,000 tokens by default"; "If you choose to truncate responses, be sure to steer agents with helpful instructions." | https://www.anthropic.com/engineering/writing-tools-for-agents (2025-09-11) |
| Ids into names | "significantly improves Claude’s precision in retrieval tasks by reducing hallucinations" | same |
| `response_format`; 206 and 72 tokens | "Here’s an example of a detailed tool response (206 tokens)"; "concise tool response (72 tokens)"; "“concise” tool responses return only thread content and exclude IDs" | same |
| Format of results | "there is no one-size-fits-all solution" | same |
| Tracebacks | "specific and actionable improvements, rather than opaque error codes or tracebacks" | same |
| What many invalid calls mean | "lots of tool errors for invalid parameters might suggest tools could use clearer descriptions or better examples" | same |
| Example inputs, 72% to 90% | "In our own internal testing, tool use examples improved accuracy from 72% to 90% on complex parameter handling." | https://www.anthropic.com/engineering/advanced-tool-use (2025-11-24) |
| Anthropic's strict subset | 400 error for "Numerical constraints (such as `minimum`, `maximum`, `multipleOf`)"; "The API accepts `minLength` and `maxLength` but doesn’t enforce them"; "`additionalProperties` (must be set to `false` for objects)"; `pattern` with a list of supported features; `enum` "which the output matches exactly" | https://platform.claude.com/docs/en/build-with-claude/structured-outputs/schema-rules |
| Enum capitals on older models | "Structured outputs don’t guarantee the capitalization of string `enum` and `const` values." The page covers models numbered 5.5 or lower, strict tool use included | https://platform.claude.com/docs/en/build-with-claude/structured-outputs/earlier-models |
| OpenAI's strict subset | Lists `minLength`, `maxLength`, `pattern`, `minimum`, `maximum` as supported, and not for fine-tuned models; "all fields or function parameters must be specified as `required`" | https://developers.openai.com/api/docs/guides/structured-outputs |
| Enums; known arguments | "Use enums and object structure to prevent invalid states. For example, `toggle_light(on: bool, off: bool)` allows for invalid calls." "Don't make the model fill arguments you already know." | https://developers.openai.com/api/docs/guides/function-calling |
| Block: truncation note, and the wild card | "Shorten content to a safe limit with a clear note that it was truncated"; "files over 400kB in size raise a tool execution error. This is because we find LLMs are smart enough to work around this by using shell commands"; the code of the message | https://engineering.block.xyz/blog/blocks-playbook-for-designing-mcp-servers (2025-06-16) |

The three-part error, the rule "suggest only when one reading is possible", the table of six failures and the advice on cursors are ours.

## Could not confirm

- How often any Claude or GPT model repairs a call after a good error. Not run, and no vendor number found.
- Which result format a current model reads best. Anthropic says to test. Block prefers Markdown or XML over JSON for tokens; the lesson does not repeat that as a rule.
- The test set behind 72% to 90%: the post does not describe it, and the lesson says so.
- That short cursors are copied more reliably by a model: marked inferred.

## Browser list

- `<order-desk>`: opens with `[]` and the red line about `status="Late"`; the three switches; invalid JSON in the box keeps the last valid call; the result box scrolls at 390 px.
- Flow `call-and-repair`: with `status "Late"`, tight and helpful it takes two calls; with vague errors it is stuck after one; with "delayed" it is stuck with a list. The first question is asked once. Text inside the two lanes at 720 and 360 wide, both themes, reduced motion.
- The number question on 6,500 accepts 5,000 to 8,000.
- Two hand notes in The idea near each other on a wide screen: no overlap with the table.
