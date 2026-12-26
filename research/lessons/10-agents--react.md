# Claims sheet: 10-agents/react

All pages opened on 2026-12-26 and read as raw text.

| Claim in the lesson | Quote | Page |
|---|---|---|
| Published October 2022, version 3 March 2023 | published 2022-10-06, updated 2023-03-10 | arXiv API, 2210.03629 |
| A thought runs nothing | "does not affect the external environment, thus leading to no observation feedback" | paper, section 2 |
| Examples: 6 and 3, written by hand | "we randomly select 6 and 3 cases from the training set and manually compose ReAct-format trajectories" | section 3.2 |
| Table 1 | Standard 28.7 / 57.1, CoT 29.4 / 56.3, CoT-SC 33.4 / 60.4, Act 25.7 / 58.9, ReAct 27.4 / 60.9, CoT-SC → ReAct 34.2 / 64.6, ReAct → CoT-SC 35.1 / 62.0 | Table 1 |
| ALFWorld 71 against 45, WebShop 40.0 against 30.1 | Tables 3 and 4, best of 6 for ALFWorld | section 4 |
| Failure shares | Table 2: 47/16, 23/-, 0/56, 29/28, false positives 6/14; "200 examples in total" | section 3.3 |
| Loops | "the model repetitively generates the previous thoughts and actions" · "derails the model reasoning" | section 3.3 |
| San Marco example | "Success: False positive" | appendix E.1 |
| Stop string, seven turns, second call, bad calls | `stop=[f"\nObservation {i}:"]`, `range(1, 8)`, `n_badcalls += 1`, second call with `Action {i}:` and `stop=[f"\n"]` | github.com/ysymyth/ReAct, hotpotqa.ipynb |
| The example question and turns | `webthink_simple6`, first example | same repository, prompts/prompts_naive.json (MIT licence) |
| "Could not find … Similar" | `self.obs = f"Could not find {entity}. Similar: …"` | same repository, wikienv.py |
| Trained for calls | "These models have been fine-tuned to both detect when a function needs to be called (depending on the user's input) and to respond with JSON that adheres to the function signature." 13 June 2023 | openai.com/index/function-calling-and-other-api-updates/ |
| tool_use block, loop end, regex rule | "contains a `tool_use` block with the tool name and a JSON object of arguments" · "The loop exits on any other stop reason" · "if you're writing a regex to extract a decision from model output, that decision should have been a tool call" | Anthropic, how tool use works |
| Interleaved thinking | "After a tool returns, Claude can reason about the result before it makes the next call or answers." | Anthropic, interleaved thinking |
| OpenAI reasoning | "Our reasoning models like `gpt-5.5` and `gpt-5.4` support interleaved thinking … is able to think in between tool calls" · "we don't expose the raw reasoning tokens emitted by the model" | OpenAI, reasoning guide |
| Prefill refused | "On models that don't support prefill, creating a message that ends with a partial `assistant` response returns a 400 error." | Anthropic, Messages API reference |
| LangChain's parser | `tool_input.strip('"')`; "Invalid Format: Missing 'Action:' after 'Thought:'" | langchain_classic/agents/output_parsers/react_single_input.py |

Checked by running: every number under Code along and Break it, by `code/10-agents/react.py` and the cells.

## Could not confirm
- No model was run. The lesson gives no comparison of text and native calls for any current model.
- "Do not add Thought/Action instructions to a model with tool calls" is our inference and is tagged so.
- What SmolLM2 writes in the optional box was not recorded or seen.

## Browser list
1. `<react-desk>` at 390 px: one column, buttons wrap, the text area grows, no sideways scroll except inside the JSON box.
2. Each preset, with the stop rule on and off. "Does not stop" with it off: tool runs 0, red sentence.
3. Flow before any edit (it starts from the authors' turn), and for each preset, wide and narrow. With the stop off and the last action a search: five lines fit in the left lane.
4. `<model-play id="runs-on">`: the line breaks in its `prompt` attribute (`&#10;`) arrive as line breaks.
5. The cell `d2-migrate` has its setup after the starter; it must run first.
6. The regex in step 1 survives Markdown.
