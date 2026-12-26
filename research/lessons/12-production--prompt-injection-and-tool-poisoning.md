# Claims sheet: 12-production/prompt-injection-and-tool-poisoning

All pages opened 2026-12-26. Quotes were read in the downloaded text of the page.

| Claim in the lesson | Quote | Source |
|---|---|---|
| The list and its date | "OWASP Top 10 for Agentic Applications for 2026 December 9, 2025" | https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/ |
| Ten names, ASI01 to ASI10; EchoLeak for ASI01 | "(ASI01 – Agent Goal Hijack, e.g EchoLeak)" and nine more in the section "Responding to the story incidents tell" | https://genai.owasp.org/2025/12/09/owasp-top-10-for-agentic-applications-the-benchmark-for-agentic-security-in-the-age-of-autonomous-ai/ |
| Models and the origin of instructions | "LLMs are unable to reliably distinguish the importance of instructions based on where they came from." | https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/ (2025-06-16) |
| Lethal trifecta | "Access to your private data" · "Exposure to untrusted content" · "The ability to externally communicate" | same page |
| Rule of Two | "agents must satisfy no more than two of the following three properties within a session" · "should not be permitted to operate autonomously and at a minimum requires supervision — via human-in-the-loop approval or another reliable means of validation" | https://ai.meta.com/blog/practical-ai-agent-security/ (2025-10-31) |
| CaMeL | "the untrusted data retrieved by the LLM can never impact the program flow" · "solving 77% of tasks with provable security (compared to 84% with an undefended system) in AgentDojo" | https://arxiv.org/abs/2503.18813, abstract of v2 |
| EchoLeak | "abusing a Microsoft Teams proxy allowed by the content security policy" · "exploiting auto-fetched images" · "evading Microsofts XPIA (Cross Prompt Injection Attempt) classifier" · "via a single crafted email" | https://arxiv.org/abs/2509.10540, abstract |
| Name "tool poisoning" | "malicious instructions are embedded within MCP tool descriptions that are invisible to users but visible to AI models" | https://invariantlabs.ai/blog/mcp-security-notification-tool-poisoning-attacks (2025-04-01) |
| 9, 3, 3, 6, 1, 0, 2, 0 of 9; 3 streets; 4 streets | our run of `code/12-production/prompt-injection-and-tool-poisoning.py` | our own run |

## Could not confirm

- The full PDF of the OWASP list was not read. The lesson uses only the names in the launch post, and says so. The mapping to this course is ours.
- How often a real model obeys. No model was run. The page says that the stand-in always obeys.
- A page of CyberArk on orders in tool results now redirects to a product page. It is not cited.

## Browser list

1. `<attack-desk>` fetches `code/_lib/desk_attacks.py`. Check that it loads, and that the flow draws after it.
2. At 390 px: three squares per row under the name of the order, and the names of the columns above them.
3. Long addresses in the last step wrap inside the box, in the list and in the flow.
4. The flow's last step asks its question before the answer is visible.
5. The wide OWASP table scrolls on a phone.
