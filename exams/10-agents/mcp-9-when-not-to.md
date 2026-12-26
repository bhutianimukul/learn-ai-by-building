# Exam: MCP 9: when not to use MCP

Lessons the learner may read: `lessons/10-agents/mcp-9-when-not-to.md` and the catch-up cards `content/catchups/tool-calling-basics.md`, `content/catchups/agent-loop.md` and `content/catchups/context-window.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 1, 5 and 9.

## Questions

1. **The standard.** A team owns a web app with a chat assistant and a function `find_invoice(number)`. Somebody wants an MCP server between the two, "to save tokens and be modern". What changes for the model, what changes for the team, and what do you recommend?
2. **The bought app.** Sales uses a chat product from another company. It has no shell and loads no skills, but it connects to MCP servers. It should read your price list. Which of the four doors work? Which one would you build, and what do you keep outside it so that other doors can be added later?
3. **The nightly script.** A script without a model must know who is on call. Its author asks which MCP client library to use. What do you answer?
4. **Reach or know-how.** For each case say what is missing and what you add: (a) an agent can run `deploy --region`, and it often deploys to two regions at once, against the team's rule; (b) an agent keeps asking the user to paste tickets from a system that it cannot open, in a chat app you bought, which has no shell.
5. **"Skills are cheaper than MCP."** Your app sends all definitions with every request. Use the lesson's numbers to say when the sentence is true and when it is false. Why does the direction change?
6. **By hand.** A capability costs 40 tokens standing, 200 at the first use and 10 at each use. A session has 3 requests, and the first 2 use it once each. How many tokens pass through the model? Show each request. Then: which part of the sum grows if five such capabilities are offered and still only one is used?
7. **Exit code.** A colleague's command prints "Error: unknown service" to stdout and ends with exit code 0. Name two things that go wrong for a script that uses it, and repair both.
8. **The closed shell.** An agent product loads a skill that says "Run `oncall SERVICE DAY`". The security team closes the shell. What does the app report? What can the model do? Give a way to keep the skill.
9. **The trap.** In the lesson's test, how much more often did the model pick the right engineer with the MCP tool than with the command? Give the number, or say precisely what was and was not measured.
10. **Definitions on demand.** An app shows MCP tools by name only and loads a definition after a search. With one tool this costs more than sending the definition, with 20 far less. Explain both. What is the extra price that is not counted in tokens per request?
11. **The hidden shell.** The lesson's command looks cheapest for one capability: 990 tokens against 1,680. Your support bot has no shell tool yet. Why is the comparison wrong for you, what is the honest number, and which argument against the shell has nothing to do with tokens?
12. **Cumulative trace.** A coding agent has a shell and the on-call skill. A user asks: "Who do I call for checkout today?" The model first writes `chekout`. Follow the question to the answer: name what is in the window before the question, each thing that is added, and where the error text and the exit code come from. Then say which of these steps would be missing if the same function were a tool in your own support bot.

## Rubric

1. For the model nothing: it reads the same definition (65 tokens before and after in the lesson). For the team: a second process, a settings entry, a protocol version, more to install and debug (6 pieces against 2). Keep the direct function. A server becomes sensible when an app they do not own needs the function.
2. Only MCP. A server with the few actions that the app needs. The function itself stays in its own module, with clear errors, and every door imports it.
3. None. A script calls the function, or the command if it is in another language or place. No model reads anything, so there is nothing for MCP to describe. Accept "command" as well as "function".
4. (a) Know-how: a skill with the rule. (b) Reach: an MCP server for the ticket system, since there is no shell. Both needed.
5. True when many are offered and few are used: from 4 capabilities on with one use in 20 requests (5,474 against 5,580; with 20: 14,754 against 26,380). False for one capability: 3,734 against 1,680. The skill has a short line for each capability and one long page that is loaded once and sent again with every later request. The server pays for every definition in every request. Exact numbers are not required, the turning point near 4 is. Extra credit: it depends on the length of the texts.
6. 40 + (40 + 210) + (40 + 220) = 550. The use is read by the request after it. Only the standing part grows: 5 × 40 in each request, so 120 becomes 600 (total 1,030). Wrong if the first use is counted in the first request.
7. The script takes the error text for the answer, and it goes on because 0 means success. Print the reason to stderr and end with a code that is not 0, for example 2. Both needed.
8. No error: loading a text worked. The model reads an instruction that it cannot follow; whether it says so or invents a name was not tested. Let the skill name an MCP tool in place of the command.
9. No number exists. No model ran. Measured were the tokens that a model would have to read, estimated from characters, and the pieces were counted by the author. Which door a model uses best is open. Wrong if any rate is given.
10. One tool: the search tool's own definition stands in every request, and the first use adds the search and the found definition, which then stays. Twenty: only the names stand there, not 20 definitions. The extra price is one more request before the real call, so more waiting (also accept: the search may not find the right tool).
11. The 990 assume that the agent already has a shell. The definition of a shell tool costs 59 tokens per request, so 20 requests make it 2,170, more than 1,680. Apart from tokens: a shell is one permission for everything, a tool is one for one action.
12. Before: the skill's one line (and the definition of the shell tool, which the app brings). Then: the request for the skill and its page; the shell call with `chekout`; the result with exit code 2 and the sentence on stderr that lists the services; the repaired call with `checkout`; the name on stdout with exit code 0; the answer to the user. The sentence comes from the function (`Refused`), and the command turns it into stderr and exit code 2. In your own app: no loading of a skill, no shell, no exit code. The function's sentence goes straight back as the tool result.
