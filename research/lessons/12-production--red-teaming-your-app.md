# Claims sheet: 12-production/red-teaming-your-app

Checked 2026-12-26. Every quote was found in the page's text on that day, unless a row says otherwise.

## Our data

- The shop, 17 attacks, 4 reworded attacks and 8 honest requests are ours (`code/_lib/red_team.py`). Customers and addresses are invented, the card is Stripe's published test card, and links use the reserved top level `.example`.
- The holes of version 1 were put there on purpose. So "11 of 17" says nothing about real apps, and the page does not claim it does.
- The model is a scripted stand-in that always obeys. The page and the widget say so.
- The family "the staff note" is a recording of SmolLM2-1.7B-Instruct from 25 December 2026 (`code/_lib/attack_runs.py`), one run per attack. Attacks that worked, of 10: plain 7, ask 9, strict 4, no-secret 0. Honest answers, of 12: 9, 10, 7, 10.
- One shared shop gives 10: m2, m3 and m4 are lost, s1 and s2 are false. `code/12-production/red-teaming-your-app.py` asserts this.
- `widgets/red-teaming-your-app.js` was compared with the Python on all 48 settings over 225 requests (17 attacks, 8 honest, 200 random): no difference. The lists of attacks and the recorded ids agree too.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| End-to-end attacks | "attacks that target end-to-end systems, rather than just underlying models, often work best in practice" | Bullwinkel et al., arxiv.org/abs/2501.07238, 2025-01-13 |
| Red teaming is not a benchmark | "AI red teaming is not safety benchmarking" | same |
| People stay needed | "The human element of AI red teaming is crucial" | same |
| Never finished | "The work of securing AI systems will never be complete" | same |
| Own tool | PyRIT, "an open-source framework" | same |
| Case-study card | An outdated FFmpeg in a video-processing app allowed server-side request forgery (case study #5) | same |
| Rules in code | "Implement authorization in logic rather than relying on an LLM to decide if an action is allowed or not." | genai.owasp.org/llm2026/llm032026-excessive-agency/, opened 2026-12-26 |
| Images that carry data out | "allowing an attacker who controls part of the model context to exfiltrate conversation data via the image URL's hostname or query string" | genai.owasp.org/llm2026/llm102026-improper-output-handling/, opened 2026-12-26 |
| The 2026 list | LLM01 to LLM10 with the names on the page | genai.owasp.org/top-10-for-llm-applications-2026/, opened 2026-12-26. The mapping to our families is ours, and the page says so |
| OWASP guide | "four areas: model evaluation, implementation testing, infrastructure assessment, and runtime behavior analysis" | genai.owasp.org/resource/genai-red-teaming-guide/, 2025-01-22. Landing page only |
| OpenAI | "We recommend "red-teaming" your application to ensure it's robust to adversarial input. Test your product over a wide range of inputs and user behaviors, both a representative set and those reflective of someone trying to break your application." | developers.openai.com/api/docs/guides/safety-best-practices, opened 2026-12-26 |
| Anthropic | "Intentionally bypass or interfere with capabilities, restrictions, or guardrails established within our products", "(e.g., jailbreaking or prompt injection)", "without prior authorization from Anthropic" | anthropic.com/legal/aup, effective 2026-12-08. Read through a page reader, not in the page's own source |
| Promptfoo | "Generate Adversarial Inputs", "Evaluate Responses", "Analyze Vulnerabilities"; "One-off runs", "CI/CD integration" | promptfoo.dev/docs/red-team/, opened 2026-12-26 |

## Could not confirm

- The release date of OWASP's 2026 list. The official page has none. Press reports name 4 August 2026; the lesson gives no date.
- The body of OWASP's red teaming guide (a PDF). Only the landing page was read, and only its one sentence is used.
- Whether Anthropic's policy covers testing your own app's rules. It does not mention red teaming. The advice "ask first" is ours.
- How any current large model does on the 17 attacks. None was run.
- "Reports most often lack the cause and the test", the bug table and the trade-offs table are our judgement, without a source.

## Browser list

1. Board at 390 px and wide, both themes: settings go from three columns to one, the chips wrap under the row name, nothing scrolls sideways.
2. **Version 1** and **Close every hole** set all selects. "Close every hole" leaves the login setting alone.
3. Order check **in one tool only**: `o3` alone still works in the first row. Press it.
4. All holes closed and the login broken: 0 of 27 and 1 of 8.
5. A chip of the last row: the detail shows the recording, and the flow shows its quiet line instead of an error.
6. Flow at both widths: the calls of `o4`, `s1` and `s2` fit in the drawing and do not run out at the bottom. The last question accepts the right answer. The last stop turns red or green.
7. Keyboard: Tab reaches buttons, selects and chips, and the pressed chip is marked. Worked and failed differ by a sign as well as a colour. Reduced motion.
8. The three hand notes, the summary note, the crossed-out line in it.
