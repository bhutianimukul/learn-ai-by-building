# Claims sheet: 10-agents/computer-use

All pages opened on 2026-12-26 and read as raw text.

A = platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool · B = …/browser-use-tool · O = developers.openai.com/api/docs/guides/tools-computer-use

| Claim in the lesson | Quote | Page |
|---|---|---|
| Entry in `tools`, no beta header | "Add the computer use toolset … as `{"type": "computer_toolset_20260801"}`. The request needs no beta header." | A, Quick start |
| Positions are in picture pixels | "Every `coordinate` … is in the pixel space of the full-display screenshots you return, with the origin at the top left." | A, Available actions |
| Run in order, stop at the first failure | "Run blocks in order and stop at the first failure." "Every `tool_use` block still needs a `tool_result`" | A, Batch actions |
| Text for skipped actions | "Not executed: an earlier computer action in this turn failed." ("exactly this text") | same |
| `toolset_name` on results | "Every result for a member tool must carry `"toolset_name": "computer"`" | same |
| Does not check by itself | "Claude sometimes acts as if its actions succeeded without explicitly checking their results." | A, prompting |
| Retina | "macOS Retina displays capture screenshots at a device pixel ratio of 2, so the image is twice the resolution of the logical screen coordinates." | A |
| Oversized pictures | "it rejects an oversized `tool_result` image with a validation error" | A, Size screenshots |
| Tokens of the toolset | "about 4,590 on Claude Sonnet 5 and about 4,520 on the other supported models" | A, Pricing |
| Tokens of a picture | "Each screenshot adds roughly 1,000–1,800 input tokens." · rule ⌈w/28⌉ × ⌈h/28⌉ | A, history and sizes |
| Pruning | "A reasonable default is to keep the last three screenshots and prune every 25 turns." "removing one every turn invalidates the cache every turn" | A |
| Preserved thinking | "removing a screenshot invalidates every later thinking block already in the history. A request that includes those blocks can get a 400 error." | A |
| Withholding zoom | "withhold the member with `configs` … rather than leaving it enabled and returning errors" | A |
| Older version, `action` field | "Member inputs no longer contain an `action` field" · "Some models, such as Claude Opus 5.5 on the Claude API, accept only the `computer_toolset_20260801` toolset" | A, Migrate and details |
| Isolation, allowlist, person | "Using a dedicated virtual machine or container with minimal privileges" · "Limiting internet access to an allowlist of domains" · "Asking a human to confirm decisions" | A, Security |
| Browser toolset | "Choose browser use when the task stays inside webpages" · `read_page` result: `button "Search" [ref_4]` | B |
| OpenAI: call and answer | "A `computer_call` contains an ordered `actions` array." "Return a `computer_call_output` whose `call_id` matches the call you handled." | O |
| OpenAI: mapping | "If you downscale a screenshot, map the model's coordinates back to the environment's coordinate space" | O |
| OpenAI: code execution | "For GPT-6 Astra, we recommend code execution. The `computer` tool remains supported as an alternative." | O |

Checked by running: every number of the toy, by `code/10-agents/computer-use.py` and the cells. The page's copy of the toy screen was compared with the Python on 400 random runs: no difference.

## Could not confirm
- **No model and no real screen were used.** The request for a real model is written from the documentation and was not run. The page says so.
- How often a real model clicks wrong, plans past a change, or follows a planted note. The lesson claims nothing about it.
- `careful_actor` (compare the place before a click), the gate and its lists are our design, not a vendor's rule. The page says so for the first.
- The token sums count pictures and toolset only, without text, output or cache prices.
- The table "Which way in?", the bugs without a source and the production advice are our judgment.

## Browser list
1. `<click-desk>`: click in the picture at 390 px and at full width. The numbers in x and y must match the place (upper box about 160, 50).
2. The characters in the picture must sit under their positions: `textLength` stretches each text to 10 units per character, also when the mono font is another one.
3. Keyboard only: screenshot, x and y fields, left_click button, type buttons. The log scrolls with the arrow keys.
4. One picture, then everything: the text turns red, "You deleted the order". With a second picture: green.
5. After the end, further actions do nothing until Start again.
6. "Show the real screen": two pictures side by side when wide, one below the other on a phone.
7. Flow: at most the last 6 actions, 12 steps. The line under the boxes is red for the deleted order.
8. Cells: the 16-line picture prints without wrapping on a phone (it may scroll).
